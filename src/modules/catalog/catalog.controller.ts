import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { CatalogService } from './catalog.service';

@ApiTags('Catalog')
@Controller()
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  // GET /categories
  @Get('categories')
  @ApiOperation({ summary: 'Get all active food categories' })
  @ApiResponse({
    status: 200,
    description: 'List of categories ordered by sortOrder',
  })
  getCategories() {
    return this.catalogService.getCategories();
  }

  // GET /categories/:id/items
  @Get('categories/:id/items')
  @ApiOperation({ summary: 'Get all menu items for a specific category' })
  @ApiParam({ name: 'id', description: 'Category UUID' })
  @ApiResponse({ status: 200, description: 'Category + its menu items' })
  @ApiResponse({ status: 404, description: 'Category not found' })
  getCategoryItems(@Param('id', ParseUUIDPipe) id: string) {
    return this.catalogService.getCategoryItems(id);
  }

  // GET /menu-items
  @Get('menu-items')
  @ApiOperation({ summary: 'Get all available menu items' })
  @ApiResponse({
    status: 200,
    description: 'Full menu list with category info',
  })
  getMenuItems() {
    return this.catalogService.getMenuItems();
  }

  // GET /menu-items/featured  ← must come BEFORE :id to avoid conflict
  @Get('menu-items/featured')
  @ApiOperation({ summary: 'Get featured items for homepage' })
  @ApiResponse({ status: 200, description: 'Featured menu items' })
  getFeaturedItems() {
    return this.catalogService.getFeaturedItems();
  }

  // GET /menu-items/:id
  @Get('menu-items/:id')
  @ApiOperation({ summary: 'Get a single menu item by ID' })
  @ApiParam({ name: 'id', description: 'MenuItem UUID' })
  @ApiResponse({ status: 200, description: 'Menu item with category' })
  @ApiResponse({ status: 404, description: 'Item not found or unavailable' })
  getMenuItem(@Param('id', ParseUUIDPipe) id: string) {
    return this.catalogService.getMenuItem(id);
  }
}
