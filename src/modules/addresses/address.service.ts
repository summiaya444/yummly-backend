import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Address } from '../../entities/address.entity';
import { CreateAddressDto, UpdateAddressDto } from './address.dto';

@Injectable()
export class AddressesService {
  constructor(
    @InjectRepository(Address)
    private readonly addressRepo: Repository<Address>,
  ) {}

  // ── GET /addresses ───────────────────────────────────────────────────────
  async getAddresses(userId: string) {
    return this.addressRepo.find({
      where: { userId },
      order: { isDefault: 'DESC', createdAt: 'ASC' },
    });
  }

  // ── POST /addresses ──────────────────────────────────────────────────────
  async createAddress(userId: string, dto: CreateAddressDto) {
    // If this is first address or explicitly set as default, handle cascade
    if (dto.isDefault) {
      await this._clearDefaults(userId);
    }

    // Auto-default if user has no addresses yet
    const count = await this.addressRepo.count({ where: { userId } });
    const isDefault = dto.isDefault ?? count === 0;

    const address = this.addressRepo.create({
      ...dto,
      userId,
      isDefault,
    });

    return this.addressRepo.save(address);
  }

  // ── PATCH /addresses/:id ─────────────────────────────────────────────────
  async updateAddress(userId: string, id: string, dto: UpdateAddressDto) {
    const address = await this._findOwned(userId, id);
    Object.assign(address, dto);
    return this.addressRepo.save(address);
  }

  // ── DELETE /addresses/:id ────────────────────────────────────────────────
  async deleteAddress(userId: string, id: string) {
    const address = await this._findOwned(userId, id);

    if (address.isDefault) {
      // Check if other addresses exist; auto-assign a new default
      const others = await this.addressRepo.find({
        where: { userId },
        order: { createdAt: 'ASC' },
      });
      const next = others.find((a) => a.id !== id);
      if (next) {
        next.isDefault = true;
        await this.addressRepo.save(next);
      }
    }

    await this.addressRepo.remove(address);
    return { message: 'Address deleted' };
  }

  // ── PATCH /addresses/:id/default ─────────────────────────────────────────
  async setDefault(userId: string, id: string) {
    const address = await this._findOwned(userId, id);

    if (address.isDefault) {
      throw new BadRequestException('Address is already the default');
    }

    await this._clearDefaults(userId);
    address.isDefault = true;
    await this.addressRepo.save(address);

    return { message: 'Default address updated', addressId: id };
  }

  // ── Helpers ──────────────────────────────────────────────────────────────
  private async _findOwned(userId: string, id: string) {
    const address = await this.addressRepo.findOne({ where: { id } });
    if (!address) throw new NotFoundException('Address not found');
    if (address.userId !== userId)
      throw new ForbiddenException('Not your address');
    return address;
  }

  private async _clearDefaults(userId: string) {
    await this.addressRepo.update(
      { userId, isDefault: true },
      { isDefault: false },
    );
  }
}
