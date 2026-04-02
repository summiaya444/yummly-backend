import {
  Controller,
  Post,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { VouchersService } from './vouchers.service';
import { ValidateVoucherDto, ApplyVoucherDto } from './voucher.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@ApiTags('Vouchers')
@ApiBearerAuth()
@Controller('vouchers')
@UseGuards(JwtAuthGuard)
export class VouchersController {
  constructor(private readonly vouchersService: VouchersService) {}

  @Post('validate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Validate a voucher and preview discount — does NOT increment usage',
  })
  @ApiResponse({
    status: 200,
    description: 'Returns discount amount and finalTotal',
  })
  @ApiResponse({
    status: 400,
    description: 'Expired / limit reached / min order not met',
  })
  @ApiResponse({ status: 404, description: 'Voucher code not found' })
  validate(@Body() dto: ValidateVoucherDto) {
    return this.vouchersService.validate(dto);
  }

  @Post('apply')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Apply voucher at checkout — returns voucherId + discount for POST /orders',
  })
  @ApiResponse({
    status: 200,
    description: 'Returns voucherId, discount, finalTotal',
  })
  @ApiResponse({ status: 400, description: 'Voucher not applicable' })
  @ApiResponse({ status: 404, description: 'Voucher code not found' })
  apply(@Body() dto: ApplyVoucherDto) {
    return this.vouchersService.apply(dto);
  }
}
