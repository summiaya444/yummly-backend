import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { Order } from '../../entities/order.entity';
import { OrderItem } from '../../entities/order-item.entity';
import { MenuItem } from '../../entities/menu-item.entity';
import { Address } from '../../entities/address.entity';
import { Voucher } from '../../entities/voucher.entity';
import { VouchersModule } from '../vouchers/vouchers.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Order, OrderItem, MenuItem, Address, Voucher]),
    VouchersModule, // ← gives us VouchersService for voucher apply logic
  ],
  controllers: [OrdersController],
  providers: [OrdersService],
})
export class OrdersModule {}
