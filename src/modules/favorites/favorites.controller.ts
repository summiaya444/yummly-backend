import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { FavoritesService } from './favorites.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { JwtPayload } from '../../common/interfaces/jwt-payload.interface';

@ApiTags('Favorites')
@ApiBearerAuth()
@Controller('favorites')
@UseGuards(JwtAuthGuard)
export class FavoritesController {
  constructor(private readonly favoritesService: FavoritesService) {}

  // GET /favorites
  @Get()
  @ApiOperation({ summary: 'Get all favorites for the logged-in user' })
  @ApiResponse({ status: 200, description: 'List of favorited menu items' })
  // eslint-disable-next-line @typescript-eslint/no-unsafe-call
  getFavorites(@CurrentUser() user: JwtPayload) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-member-access
    return this.favoritesService.getFavorites(user.sub);
  }

  // POST /favorites/:menuItemId
  @Post(':menuItemId')
  @ApiOperation({ summary: 'Add a menu item to favorites' })
  @ApiParam({ name: 'menuItemId', description: 'MenuItem UUID' })
  @ApiResponse({ status: 201, description: 'Added to favorites' })
  @ApiResponse({ status: 409, description: 'Already in favorites' })
  @ApiResponse({ status: 404, description: 'Menu item not found' })
  addFavorite(
    // eslint-disable-next-line @typescript-eslint/no-unsafe-call
    @CurrentUser() user: JwtPayload,
    @Param('menuItemId', ParseUUIDPipe) menuItemId: string,
  ) {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-unsafe-member-access
    return this.favoritesService.addFavorite(user.sub, menuItemId);
  }

  // DELETE /favorites/:menuItemId
  @Delete(':menuItemId')
  @ApiOperation({ summary: 'Remove a menu item from favorites' })
  @ApiParam({ name: 'menuItemId', description: 'MenuItem UUID' })
  @ApiResponse({ status: 200, description: 'Removed from favorites' })
  @ApiResponse({ status: 404, description: 'Favorite not found' })
  removeFavorite(
    // eslint-disable-next-line @typescript-eslint/no-unsafe-call
    @CurrentUser() user: JwtPayload,
    @Param('menuItemId', ParseUUIDPipe) menuItemId: string,
  ) {
    return this.favoritesService.removeFavorite(user.sub, menuItemId);
  }
}
