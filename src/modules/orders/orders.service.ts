import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Inject,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import Redis from 'ioredis';

import { Order, OrderStatus, PaymentMethod } from '../../entities/order.entity';
import { OrderItem } from '../../entities/order-item.entity';
import { MenuItem } from '../../entities/menu-item.entity';
import { Address } from '../../entities/address.entity';
import { Voucher } from '../../entities/voucher.entity';
import { VouchersService } from '../vouchers/vouchers.service';
import { REDIS_CLIENT } from '../../common/redis/redis.module';
import { CreateOrderDto } from './order.dto';

const DELIVERY_FEE = 99;
const ORDER_STATUS_TTL = 60;

const VALID_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  [OrderStatus.PENDING]: [OrderStatus.CONFIRMED, OrderStatus.CANCELLED],
  [OrderStatus.CONFIRMED]: [OrderStatus.PREPARING, OrderStatus.CANCELLED],
  [OrderStatus.PREPARING]: [OrderStatus.OUT_FOR_DELIVERY],
  [OrderStatus.OUT_FOR_DELIVERY]: [OrderStatus.DELIVERED],
  [OrderStatus.DELIVERED]: [],
  [OrderStatus.CANCELLED]: [],
};

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order) private readonly orderRepo: Repository<Order>,
    @InjectRepository(OrderItem)
    private readonly orderItemRepo: Repository<OrderItem>,
    @InjectRepository(MenuItem)
    private readonly menuItemRepo: Repository<MenuItem>,
    @InjectRepository(Address)
    private readonly addressRepo: Repository<Address>,
    @InjectRepository(Voucher)
    private readonly voucherRepo: Repository<Voucher>,
    private readonly vouchersService: VouchersService,
    private readonly dataSource: DataSource,
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
  ) {}

  async createOrder(userId: string, dto: CreateOrderDto) {
    // 1. Validate address
    const address = await this.addressRepo.findOne({
      where: { id: dto.addressId },
    });
    if (!address) throw new NotFoundException('Address not found');
    if (address.userId !== userId)
      throw new ForbiddenException('Not your address');

    // 2. Load & validate menu items
    const menuItemIds = dto.items.map((i) => i.menuItemId);
    const menuItems = await this.menuItemRepo.findByIds(menuItemIds);

    if (menuItems.length !== menuItemIds.length) {
      const missing = menuItemIds.filter(
        (id) => !menuItems.map((m) => m.id).includes(id),
      );
      throw new NotFoundException(
        `Menu items not found: ${missing.join(', ')}`,
      );
    }

    const unavailable = menuItems.filter((m) => !m.isAvailable);
    if (unavailable.length)
      throw new BadRequestException(
        `Currently unavailable: ${unavailable.map((m) => m.name).join(', ')}`,
      );

    // 3. Build items + subtotal
    const menuItemMap = new Map(menuItems.map((m) => [m.id, m]));
    let subtotal = 0;

    const orderItemsData = dto.items.map((i) => {
      const menuItem = menuItemMap.get(i.menuItemId)!;
      const unitPrice = Number(menuItem.price);
      const totalPrice = unitPrice * i.quantity;
      subtotal += totalPrice;
      return {
        menuItemId: i.menuItemId,
        quantity: i.quantity,
        unitPrice,
        totalPrice,
        itemNameSnapshot: menuItem.name,
      };
    });

    // 4. Apply voucher
    let discountAmount = 0;
    let voucherId: string | undefined;
    if (dto.voucherCode) {
      const applied = await this.vouchersService.apply({
        code: dto.voucherCode,
        cartTotal: subtotal,
      });
      discountAmount = applied.discount;
      voucherId = applied.voucherId;
    }

    // 5. Totals
    const totalAmount = subtotal - discountAmount + DELIVERY_FEE;

    // 6. Transaction — save order + items + increment voucher atomically
    const savedOrder = await this.dataSource.transaction(async (manager) => {
      // Use Object.assign to avoid TypeORM DeepPartial<Order> strictness with optional fields
      const order = Object.assign(manager.create(Order), {
        userId,
        subtotal,
        discountAmount,
        deliveryFee: DELIVERY_FEE,
        totalAmount,
        paymentMethod: dto.paymentMethod ?? PaymentMethod.CASH_ON_DELIVERY,
        notes: dto.notes ?? undefined,
        voucherId: voucherId ?? undefined,
        deliveryAddress: {
          label: address.label,
          streetAddress: address.streetAddress,
          city: address.city,
          area: address.area ?? undefined,
          instructions: address.instructions ?? undefined,
        },
      });

      const newOrder = await manager.save(Order, order);

      const items = orderItemsData.map((item) =>
        manager.create(OrderItem, { ...item, orderId: newOrder.id }),
      );
      await manager.save(OrderItem, items);

      // Increment voucher usage inside same transaction scope
      if (voucherId) {
        await manager.increment(Voucher, { id: voucherId }, 'usedCount', 1);
      }

      return newOrder;
    });

    // 7. Cache initial order status in Redis
    await this._cacheStatus(savedOrder.id, OrderStatus.PENDING);

    // 8. Bust voucher Redis cache if used (usedCount already incremented in transaction)
    if (voucherId) {
      const voucher = await this.voucherRepo.findOne({
        where: { id: voucherId },
      });
      if (voucher) {
        await this.redis.del(`voucher:${voucher.code.toUpperCase()}`);
      }
    }
    // Return full order with items
    return this.getOrderById(userId, savedOrder.id);
  }
  async getOrders(userId: string) {
    return this.orderRepo.find({
      where: { userId },
      relations: ['items', 'voucher'],
      order: { createdAt: 'DESC' },
    });
  }

  async getOrderById(userId: string, id: string) {
    const order = await this.orderRepo.findOne({
      where: { id },
      relations: ['items', 'items.menuItem', 'voucher'],
    });
    if (!order) throw new NotFoundException('Order not found');
    if (order.userId !== userId) throw new ForbiddenException('Not your order');
    return order;
  }

  async trackOrder(userId: string, orderId: string) {
    const order = await this.orderRepo.findOne({
      where: { id: orderId },
      select: [
        'id',
        'userId',
        'orderNumber',
        'status',
        'createdAt',
        'updatedAt',
      ],
    });
    if (!order) throw new NotFoundException('Order not found');
    if (order.userId !== userId) throw new ForbiddenException('Not your order');

    const cached = await this.redis.get(`order:status:${orderId}`);
    const status = cached ? (cached as OrderStatus) : order.status;

    return {
      orderId: order.id,
      orderNumber: order.orderNumber,
      status,
      updatedAt: order.updatedAt,
      timeline: this._buildTimeline(status),
    };
  }

  async updateStatus(orderId: string, newStatus: OrderStatus) {
    const order = await this.orderRepo.findOne({ where: { id: orderId } });
    if (!order) throw new NotFoundException('Order not found');

    const allowed = VALID_TRANSITIONS[order.status];
    if (!allowed.includes(newStatus))
      throw new BadRequestException(
        `Cannot transition from ${order.status} to ${newStatus}`,
      );

    order.status = newStatus;
    await this.orderRepo.save(order);
    await this._cacheStatus(orderId, newStatus);
    return order;
  }

  private async _cacheStatus(orderId: string, status: OrderStatus) {
    await this.redis.setex(`order:status:${orderId}`, ORDER_STATUS_TTL, status);
  }

  private _buildTimeline(currentStatus: OrderStatus) {
    const steps = [
      OrderStatus.PENDING,
      OrderStatus.CONFIRMED,
      OrderStatus.PREPARING,
      OrderStatus.OUT_FOR_DELIVERY,
      OrderStatus.DELIVERED,
    ];
    const idx = steps.indexOf(currentStatus);
    return steps.map((step, i) => ({
      status: step,
      label: this._statusLabel(step),
      completed: i <= idx,
      current: i === idx,
    }));
  }

  private _statusLabel(status: OrderStatus): string {
    const labels: Record<OrderStatus, string> = {
      [OrderStatus.PENDING]: 'Order Placed',
      [OrderStatus.CONFIRMED]: 'Order Confirmed',
      [OrderStatus.PREPARING]: 'Being Prepared',
      [OrderStatus.OUT_FOR_DELIVERY]: 'Out for Delivery',
      [OrderStatus.DELIVERED]: 'Delivered',
      [OrderStatus.CANCELLED]: 'Cancelled',
    };
    return labels[status];
  }
}
