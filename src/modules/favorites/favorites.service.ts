import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Favorite } from '../../entities/favorite.entity';
import { MenuItem } from '../../entities/menu-item.entity';

@Injectable()
export class FavoritesService {
  constructor(
    @InjectRepository(Favorite)
    private readonly favoriteRepo: Repository<Favorite>,
    @InjectRepository(MenuItem)
    private readonly menuItemRepo: Repository<MenuItem>,
  ) {}

  // ── GET /favorites ───────────────────────────────────────────────────────
  async getFavorites(userId: string) {
    return this.favoriteRepo.find({
      where: { userId },
      relations: ['menuItem', 'menuItem.category'],
      order: { createdAt: 'DESC' },
    });
  }

  // ── POST /favorites/:menuItemId ──────────────────────────────────────────
  async addFavorite(userId: string, menuItemId: string) {
    const item = await this.menuItemRepo.findOne({
      where: { id: menuItemId },
    });
    if (!item) throw new NotFoundException('Menu item not found');

    const exists = await this.favoriteRepo.findOne({
      where: { userId, menuItemId },
    });
    if (exists) throw new ConflictException('Already in favorites');

    const favorite = this.favoriteRepo.create({ userId, menuItemId });
    await this.favoriteRepo.save(favorite);

    return { message: 'Added to favorites', menuItemId };
  }

  // ── DELETE /favorites/:menuItemId ────────────────────────────────────────
  async removeFavorite(userId: string, menuItemId: string) {
    const favorite = await this.favoriteRepo.findOne({
      where: { userId, menuItemId },
    });
    if (!favorite) throw new NotFoundException('Favorite not found');

    await this.favoriteRepo.remove(favorite);
    return { message: 'Removed from favorites', menuItemId };
  }
}
