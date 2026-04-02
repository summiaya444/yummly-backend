import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from '../../entities/category.entity';
import { MenuItem } from '../../entities/menu-item.entity';

@Injectable()
export class CatalogService {
  constructor(
    @InjectRepository(Category)
    private readonly categoryRepo: Repository<Category>,
    @InjectRepository(MenuItem)
    private readonly menuItemRepo: Repository<MenuItem>,
  ) {}

  // ── GET /categories ──────────────────────────────────────────────────────
  async getCategories() {
    return this.categoryRepo.find({
      where: { isActive: true },
      order: { sortOrder: 'ASC' },
    });
  }

  // ── GET /categories/:id/items ────────────────────────────────────────────
  async getCategoryItems(id: string) {
    const category = await this.categoryRepo.findOne({
      where: { id, isActive: true },
    });
    if (!category) throw new NotFoundException('Category not found');

    const items = await this.menuItemRepo.find({
      where: { categoryId: id, isAvailable: true },
      order: { sortOrder: 'ASC' },
    });

    return { category, items };
  }

  // ── GET /menu-items ──────────────────────────────────────────────────────
  async getMenuItems() {
    return this.menuItemRepo.find({
      where: { isAvailable: true },
      relations: ['category'],
      order: { sortOrder: 'ASC' },
    });
  }

  // ── GET /menu-items/featured ─────────────────────────────────────────────
  async getFeaturedItems() {
    return this.menuItemRepo.find({
      where: { isFeatured: true, isAvailable: true },
      relations: ['category'],
      order: { sortOrder: 'ASC' },
    });
  }

  // ── GET /menu-items/:id ──────────────────────────────────────────────────
  async getMenuItem(id: string) {
    const item = await this.menuItemRepo.findOne({
      where: { id, isAvailable: true },
      relations: ['category'],
    });
    if (!item) throw new NotFoundException('Menu item not found');
    return item;
  }
}
