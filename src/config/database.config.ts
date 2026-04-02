import { registerAs } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { User } from '../entities/user.entity';
import { Address } from '../entities/address.entity';
import { Category } from '../entities/category.entity';
import { MenuItem } from '../entities/menu-item.entity';
import { Favorite } from '../entities/favorite.entity';
import { Voucher } from '../entities/voucher.entity';
import { Order } from '../entities/order.entity';
import { OrderItem } from '../entities/order-item.entity';

export default registerAs(
  'database',
  (): TypeOrmModuleOptions => ({
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    username: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '12345',
    database: process.env.DB_NAME || 'yummly',
    entities: [
      User,
      Address,
      Category,
      MenuItem,
      Favorite,
      Voucher,
      Order,
      OrderItem,
    ],
    synchronize: process.env.NODE_ENV !== 'production', // auto-create tables in dev
    logging: process.env.NODE_ENV === 'development',
  }),
);
