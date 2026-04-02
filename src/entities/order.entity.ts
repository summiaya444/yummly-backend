import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from './user.entity';
import { Voucher } from './voucher.entity';
import { OrderItem } from './order-item.entity';

export enum OrderStatus {
  PENDING = 'pending', // just placed
  CONFIRMED = 'confirmed', // restaurant confirmed
  PREPARING = 'preparing', // being cooked
  OUT_FOR_DELIVERY = 'out_for_delivery',
  DELIVERED = 'delivered', // happy ending
  CANCELLED = 'cancelled', // sad ending
}

export enum PaymentMethod {
  CASH_ON_DELIVERY = 'cash_on_delivery',
  // ONLINE = 'online' -- will add later
}

export enum PaymentStatus {
  PENDING = 'pending',
  PAID = 'paid',
}

@Entity('orders')
export class Order {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    name: 'order_number',
    unique: true,
    generated: 'increment',
    type: 'int',
  })
  orderNumber: number; // human-readable: #1001, #1002

  @Column({
    type: 'enum',
    enum: OrderStatus,
    default: OrderStatus.PENDING,
  })
  status: OrderStatus;

  // --- Price Breakdown ---
  @Column({ name: 'subtotal', type: 'decimal', precision: 10, scale: 2 })
  subtotal: number; // sum of all item prices

  @Column({
    name: 'discount_amount',
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
  })
  discountAmount: number; // from voucher

  @Column({
    name: 'delivery_fee',
    type: 'decimal',
    precision: 10,
    scale: 2,
    default: 0,
  })
  deliveryFee: number;

  @Column({ name: 'total_amount', type: 'decimal', precision: 10, scale: 2 })
  totalAmount: number; // subtotal - discount + delivery

  // --- Payment ---
  @Column({
    name: 'payment_method',
    type: 'enum',
    enum: PaymentMethod,
    default: PaymentMethod.CASH_ON_DELIVERY,
  })
  paymentMethod: PaymentMethod;

  @Column({
    name: 'payment_status',
    type: 'enum',
    enum: PaymentStatus,
    default: PaymentStatus.PENDING,
  })
  paymentStatus: PaymentStatus;

  // --- Delivery Address (snapshot) ---
  // We store a snapshot so if user edits address later, order history stays accurate
  @Column({ name: 'delivery_address', type: 'jsonb' })
  deliveryAddress: {
    label: string;
    streetAddress: string;
    city: string;
    area: string;
    instructions: string;
  };

  @Column({ type: 'text', nullable: true })
  notes: string; // special instructions from user

  // --- Relations ---
  @ManyToOne(() => User, (user) => user.orders, {
    onDelete: 'SET NULL',
    nullable: true,
  })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'user_id', nullable: true })
  userId: string;

  @ManyToOne(() => Voucher, (voucher) => voucher.orders, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'voucher_id' })
  voucher: Voucher;

  @Column({ name: 'voucher_id', nullable: true })
  voucherId: string;

  @OneToMany(() => OrderItem, (item) => item.order, { cascade: true })
  items: OrderItem[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
