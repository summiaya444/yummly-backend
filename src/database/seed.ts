import 'dotenv/config';
import { DataSource } from 'typeorm';
import { User } from '../entities/user.entity';
import { Address } from '../entities/address.entity';
import { Category } from '../entities/category.entity';
import { MenuItem } from '../entities/menu-item.entity';
import { Favorite } from '../entities/favorite.entity';
import { Voucher } from '../entities/voucher.entity';
import { Order } from '../entities/order.entity';
import { OrderItem } from '../entities/order-item.entity';
import { DiscountType } from '../entities/voucher.entity';

const AppDataSource = new DataSource({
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
  synchronize: true,
});

async function seed() {
  await AppDataSource.initialize();
  console.log('🔌 Connected to DB');

  // ── Wipe in safe order (children first) ──────────────────────────────────
  await AppDataSource.query(`TRUNCATE TABLE
    order_items, orders, favorites, menu_items, categories, vouchers, addresses, users
    RESTART IDENTITY CASCADE`);
  console.log('🧹 Cleared existing data');

  // ── Categories ────────────────────────────────────────────────────────────
  const categoryRepo = AppDataSource.getRepository(Category);

  const categories = await categoryRepo.save([
    {
      name: 'Pakistani / Desi',
      description: 'Hearty curries, biryanis, and classic desi comfort food',
      image:
        'https://images.unsplash.com/photo-1631515243349-e0cb75fb8d3a?w=400',
      sortOrder: 1,
    },
    {
      name: 'Fast Food',
      description: 'Burgers, wraps, fries — quick bites done right',
      image:
        'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400',
      sortOrder: 2,
    },
    {
      name: 'Chinese / Asian',
      description: 'Woks, noodles, dumplings and bold umami flavors',
      image: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=400',
      sortOrder: 3,
    },
    {
      name: 'Italian',
      description: 'Pizzas, pastas, and everything in between',
      image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=400',
      sortOrder: 4,
    },
    {
      name: 'BBQ / Grill',
      description: 'Smoky kebabs, tikkas, and charcoal-grilled meats',
      image:
        'https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?w=400',
      sortOrder: 5,
    },
    {
      name: 'Beverages & Desserts',
      description: 'Shakes, chai, gulab jamun and sweet endings',
      image: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=400',
      sortOrder: 6,
    },
  ]);

  console.log(`✅ ${categories.length} categories seeded`);

  // ── Menu Items ────────────────────────────────────────────────────────────
  const menuItemRepo = AppDataSource.getRepository(MenuItem);

  const [desi, fastFood, chinese, italian, bbq, desserts] = categories;

  await menuItemRepo.save([
    // Pakistani / Desi
    {
      name: 'Chicken Biryani',
      description:
        'Slow-cooked basmati rice with spiced chicken, saffron and fried onions',
      price: 450,
      image:
        'https://images.unsplash.com/photo-1631515243349-e0cb75fb8d3a?w=400',
      category: desi,
      isFeatured: true,
      preparationTime: 25,
      sortOrder: 1,
    },
    {
      name: 'Beef Karahi',
      description:
        'Tender beef cooked in a tomato-based karahi masala with green chillies',
      price: 680,
      image:
        'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=400',
      category: desi,
      isFeatured: true,
      preparationTime: 30,
      sortOrder: 2,
    },
    {
      name: 'Daal Makhani',
      description:
        'Creamy black lentils slow-cooked overnight with butter and spices',
      price: 320,
      image: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=400',
      category: desi,
      preparationTime: 20,
      sortOrder: 3,
    },
    {
      name: 'Nihari',
      description:
        'Slow-braised beef shank with a rich, aromatic gravy — a breakfast classic',
      price: 580,
      image:
        'https://images.unsplash.com/photo-1574653853027-5382a3d23a15?w=400',
      category: desi,
      preparationTime: 20,
      sortOrder: 4,
    },

    // Fast Food
    {
      name: 'Zinger Burger',
      description:
        'Crispy spiced chicken fillet, coleslaw and mayo in a toasted bun',
      price: 350,
      image:
        'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400',
      category: fastFood,
      isFeatured: true,
      preparationTime: 12,
      sortOrder: 1,
    },
    {
      name: 'Smash Burger',
      description:
        'Double smashed beef patty, American cheese, pickles and special sauce',
      price: 480,
      image: 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=400',
      category: fastFood,
      preparationTime: 15,
      sortOrder: 2,
    },
    {
      name: 'Loaded Fries',
      description:
        'Crispy fries topped with cheese sauce, jalapeños and grilled chicken',
      price: 280,
      image:
        'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=400',
      category: fastFood,
      preparationTime: 10,
      sortOrder: 3,
    },
    {
      name: 'Chicken Shawarma Wrap',
      description:
        'Marinated chicken, garlic sauce, veggies in a warm flatbread',
      price: 300,
      image: 'https://images.unsplash.com/photo-1561651823-34feb02250e4?w=400',
      category: fastFood,
      preparationTime: 10,
      sortOrder: 4,
    },

    // Chinese / Asian
    {
      name: 'Chicken Chow Mein',
      description:
        'Stir-fried egg noodles with chicken, peppers and soy-ginger sauce',
      price: 380,
      image:
        'https://images.unsplash.com/photo-1612929633738-8fe44f7ec841?w=400',
      category: chinese,
      isFeatured: true,
      preparationTime: 18,
      sortOrder: 1,
    },
    {
      name: 'Kung Pao Chicken',
      description:
        'Diced chicken with peanuts, dried chillies and Sichuan pepper in a wok',
      price: 420,
      image:
        'https://images.unsplash.com/photo-1525755662778-989d0524087e?w=400',
      category: chinese,
      preparationTime: 20,
      sortOrder: 2,
    },
    {
      name: 'Steamed Momos',
      description: '8-piece chicken dumplings served with spicy tomato chutney',
      price: 260,
      image: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=400',
      category: chinese,
      preparationTime: 15,
      sortOrder: 3,
    },
    {
      name: 'Beef Fried Rice',
      description:
        'Wok-tossed jasmine rice with beef strips, egg and spring onions',
      price: 360,
      image:
        'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=400',
      category: chinese,
      preparationTime: 15,
      sortOrder: 4,
    },

    // Italian
    {
      name: 'Margherita Pizza',
      description:
        'San Marzano tomato base, fresh mozzarella, basil on a thin crust',
      price: 650,
      image:
        'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=400',
      category: italian,
      isFeatured: true,
      preparationTime: 20,
      sortOrder: 1,
    },
    {
      name: 'Pepperoni Pizza',
      description:
        'Classic tomato base loaded with pepperoni and melted mozzarella',
      price: 750,
      image:
        'https://images.unsplash.com/photo-1628840042765-356cda07504e?w=400',
      category: italian,
      preparationTime: 22,
      sortOrder: 2,
    },
    {
      name: 'Penne Arrabbiata',
      description:
        'Al dente penne in a fiery tomato and garlic sauce with fresh parsley',
      price: 480,
      image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=400',
      category: italian,
      preparationTime: 18,
      sortOrder: 3,
    },
    {
      name: 'Chicken Alfredo',
      description:
        'Fettuccine in a rich parmesan cream sauce with grilled chicken breast',
      price: 580,
      image:
        'https://images.unsplash.com/photo-1645112411341-6c4fd023882a?w=400',
      category: italian,
      preparationTime: 20,
      sortOrder: 4,
    },

    // BBQ / Grill
    {
      name: 'Seekh Kebab Platter',
      description:
        '4 juicy minced beef seekh kebabs with raita, chutney and naan',
      price: 520,
      image:
        'https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?w=400',
      category: bbq,
      isFeatured: true,
      preparationTime: 20,
      sortOrder: 1,
    },
    {
      name: 'Chicken Tikka',
      description:
        'Marinated boneless chicken pieces charcoal-grilled to perfection',
      price: 580,
      image:
        'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?w=400',
      category: bbq,
      preparationTime: 25,
      sortOrder: 2,
    },
    {
      name: 'Chapli Kebab',
      description:
        'Peshawar-style flat beef patties with tomato, onion and coriander',
      price: 420,
      image: 'https://images.unsplash.com/photo-1551248429-40975aa4de74?w=400',
      category: bbq,
      preparationTime: 18,
      sortOrder: 3,
    },
    {
      name: 'Mixed Grill Platter',
      description:
        'Seekh kebab, chicken tikka, boti kebab — served with naan and sides',
      price: 950,
      image: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=400',
      category: bbq,
      preparationTime: 30,
      sortOrder: 4,
    },

    // Beverages & Desserts
    {
      name: 'Karak Chai',
      description:
        'Strong, milky Pakistani tea brewed with cardamom and ginger',
      price: 80,
      image: 'https://images.unsplash.com/photo-1561336313-0bd5e0b27ec8?w=400',
      category: desserts,
      preparationTime: 5,
      sortOrder: 1,
    },
    {
      name: 'Mango Shake',
      description:
        'Thick, chilled shake made with real Sindhri mangoes and milk',
      price: 180,
      image: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=400',
      category: desserts,
      isFeatured: true,
      preparationTime: 5,
      sortOrder: 2,
    },
    {
      name: 'Gulab Jamun',
      description:
        '4 soft milk-solid dumplings soaked in rose-cardamom sugar syrup',
      price: 150,
      image:
        'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=400',
      category: desserts,
      preparationTime: 5,
      sortOrder: 3,
    },
    {
      name: 'Chocolate Lava Cake',
      description:
        'Warm chocolate cake with a molten centre, served with vanilla ice cream',
      price: 320,
      image:
        'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=400',
      category: desserts,
      preparationTime: 12,
      sortOrder: 4,
    },
  ]);

  console.log(`✅ 24 menu items seeded`);

  // ── Vouchers ──────────────────────────────────────────────────────────────
  const voucherRepo = AppDataSource.getRepository(Voucher);

  await voucherRepo.save([
    {
      code: 'WELCOME20',
      description: 'Welcome offer — 20% off your first order',
      discountType: DiscountType.PERCENTAGE,
      discountValue: 20,
      minimumOrderAmount: 300,
      maximumDiscountAmount: 200,
      usageLimit: 1000,
      isActive: true,
    },
    {
      code: 'EID50',
      description: 'Eid special — flat Rs. 50 off on orders above Rs. 500',
      discountType: DiscountType.FLAT,
      discountValue: 50,
      minimumOrderAmount: 500,
      usageLimit: 500,
      isActive: true,
      expiresAt: new Date('2025-12-31'),
    },
    {
      code: 'FLAT100',
      description: 'Rs. 100 off on orders above Rs. 800 — no expiry',
      discountType: DiscountType.FLAT,
      discountValue: 100,
      minimumOrderAmount: 800,
      usageLimit: null, // unlimited
      isActive: true,
    },
  ]);

  console.log(`✅ 3 vouchers seeded`);
  console.log('\n🎉 Seed complete!');
  await AppDataSource.destroy();
}

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
