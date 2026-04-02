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
import { Category } from './category.entity';
import { OrderItem } from './order-item.entity';
import { Favorite } from './favorite.entity';

@Entity('menu_items')
export class MenuItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string; // e.g. "Chicken Biryani", "Zinger Burger"

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price: number; // in PKR

  @Column({ nullable: true })
  image: string; // URL to food image

  @Column({ name: 'is_available', default: true })
  isAvailable: boolean; // can be toggled if item runs out

  @Column({ name: 'is_featured', default: false })
  isFeatured: boolean; // show on homepage/top of category

  @Column({ name: 'preparation_time', nullable: true })
  preparationTime: number; // in minutes, e.g. 20

  @Column({ name: 'sort_order', default: 0 })
  sortOrder: number;

  // eslint-disable-next-line @typescript-eslint/no-unsafe-return
  @ManyToOne(() => Category, (category) => category.menuItems, {
    onDelete: 'SET NULL',
    nullable: true,
  })
  @JoinColumn({ name: 'category_id' })
  category: Category;

  @Column({ name: 'category_id', nullable: true })
  categoryId: string;

  // eslint-disable-next-line @typescript-eslint/no-unsafe-return
  @OneToMany(() => OrderItem, (orderItem: OrderItem) => orderItem.menuItem)
  orderItems: OrderItem[];

  @OneToMany(() => Favorite, (favorite: Favorite) => favorite.menuItem, {
    cascade: true,
  })
  favorites: Favorite[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
