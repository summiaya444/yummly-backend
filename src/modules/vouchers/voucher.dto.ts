import { IsString, IsNotEmpty, IsNumber, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ValidateVoucherDto {
  @ApiProperty({ example: 'WELCOME20' })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiProperty({ example: 950, description: 'Cart subtotal in PKR' })
  @IsNumber()
  @Min(0)
  cartTotal: number;
}

export class ApplyVoucherDto {
  @ApiProperty({ example: 'WELCOME20' })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiProperty({ example: 950, description: 'Cart subtotal in PKR' })
  @IsNumber()
  @Min(0)
  cartTotal: number;
}
