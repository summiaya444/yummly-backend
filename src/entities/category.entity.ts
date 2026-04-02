import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { MenuItem } from './menu-item.entity';

@Entity('categories')
export class Category {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  name: string; // e.g. "Pakistani / Desi", "Fast Food", "Chinese / Asian"

  @Column({ nullable: true })
  description: string;

  @Column({ nullable: true })
  image: string; // banner/icon image URL

  @Column({ name: 'sort_order', default: 0 })
  sortOrder: number; // controls display order in app

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  // eslint-disable-next-line @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-member-access
  @OneToMany(() => MenuItem, (item: MenuItem) => item.category)
  menuItems: MenuItem[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
