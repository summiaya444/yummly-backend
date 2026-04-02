import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from './user.entity';

@Entity('addresses')
export class Address {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  label: string; // e.g. "Home", "Office", "Other"

  @Column({ name: 'street_address' })
  streetAddress: string;

  @Column()
  city: string;

  @Column({ nullable: true })
  area: string; // e.g. "DHA Phase 5", "Gulshan-e-Iqbal"

  @Column({ nullable: true })
  instructions: string; // delivery instructions

  @Column({ name: 'is_default', default: false })
  isDefault: boolean;

  // eslint-disable-next-line @typescript-eslint/no-unsafe-return
  @ManyToOne(() => User, (user) => user.addresses, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'user_id' })
  userId: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
