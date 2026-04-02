import {
  Injectable,
  BadRequestException,
  NotFoundException,
  Inject,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import Redis from 'ioredis';
import { Voucher, DiscountType } from '../../entities/voucher.entity';
import { REDIS_CLIENT } from '../../common/redis/redis.module';
import { ValidateVoucherDto, ApplyVoucherDto } from './voucher.dto';

const VOUCHER_CACHE_TTL = 300; // 5 minutes

@Injectable()
export class VouchersService {
  constructor(
    @InjectRepository(Voucher)
    private readonly voucherRepo: Repository<Voucher>,
    @Inject(REDIS_CLIENT)
    private readonly redis: Redis,
  ) {}

  async validate(dto: ValidateVoucherDto) {
    const voucher = await this._getVoucher(dto.code);
    this._assertApplicable(voucher, dto.cartTotal);
    const discount = this._calcDiscount(voucher, dto.cartTotal);

    return {
      valid: true,
      code: voucher.code,
      description: voucher.description,
      discountType: voucher.discountType,
      discountValue: Number(voucher.discountValue),
      discount,
      finalTotal: dto.cartTotal - discount,
    };
  }

  async apply(dto: ApplyVoucherDto): Promise<{
    voucherId: string;
    discount: number;
    finalTotal: number;
  }> {
    const voucher = await this._getVoucher(dto.code);
    this._assertApplicable(voucher, dto.cartTotal);
    const discount = this._calcDiscount(voucher, dto.cartTotal);

    return {
      voucherId: voucher.id,
      discount,
      finalTotal: dto.cartTotal - discount,
    };
  }

  async incrementUsage(voucherId: string) {
    await this.voucherRepo.increment({ id: voucherId }, 'usedCount', 1);
    const voucher = await this.voucherRepo.findOne({
      where: { id: voucherId },
    });
    if (voucher) {
      await this.redis.del(`voucher:${voucher.code.toUpperCase()}`);
    }
  }

  private async _getVoucher(code: string): Promise<Voucher> {
    const cacheKey = `voucher:${code.toUpperCase()}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return JSON.parse(cached) as Voucher;

    const voucher = await this.voucherRepo.findOne({
      where: { code: code.toUpperCase() },
    });
    if (!voucher) throw new NotFoundException('Voucher code not found');

    await this.redis.setex(
      cacheKey,
      VOUCHER_CACHE_TTL,
      JSON.stringify(voucher),
    );
    return voucher;
  }

  private _assertApplicable(voucher: Voucher, cartTotal: number) {
    if (!voucher.isActive)
      throw new BadRequestException('This voucher is no longer active');

    if (voucher.expiresAt && new Date(voucher.expiresAt) < new Date())
      throw new BadRequestException('This voucher has expired');

    if (voucher.usageLimit !== null && voucher.usedCount >= voucher.usageLimit)
      throw new BadRequestException('This voucher has reached its usage limit');

    if (cartTotal < Number(voucher.minimumOrderAmount))
      throw new BadRequestException(
        `Minimum order amount for this voucher is Rs. ${voucher.minimumOrderAmount}`,
      );
  }

  private _calcDiscount(voucher: Voucher, cartTotal: number): number {
    let discount = 0;

    if (voucher.discountType === DiscountType.PERCENTAGE) {
      discount = (cartTotal * Number(voucher.discountValue)) / 100;
      if (
        voucher.maximumDiscountAmount &&
        discount > Number(voucher.maximumDiscountAmount)
      )
        discount = Number(voucher.maximumDiscountAmount);
    } else {
      discount = Number(voucher.discountValue);
    }

    return Math.min(discount, cartTotal);
  }
}
