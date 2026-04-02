import {
  Controller,
  Post,
  Get,
  Body,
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
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './order.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { JwtPayload } from '../../common/interfaces/jwt-payload.interface';

@ApiTags('Orders')
@ApiBearerAuth()
@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @ApiOperation({
    summary: 'Place a new order',
    description:
      'Validates items, applies voucher, snapshots address — all in one transaction.',
  })
  @ApiResponse({ status: 201, description: 'Order placed successfully' })
  @ApiResponse({
    status: 400,
    description: 'Item unavailable or voucher invalid',
  })
  @ApiResponse({ status: 404, description: 'Menu item or address not found' })
  createOrder(@CurrentUser() user: JwtPayload, @Body() dto: CreateOrderDto) {
    return this.ordersService.createOrder(user.sub, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get order history for logged-in user' })
  @ApiResponse({ status: 200, description: 'Orders newest first' })
  getOrders(@CurrentUser() user: JwtPayload) {
    return this.ordersService.getOrders(user.sub);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get full order details by ID' })
  @ApiParam({ name: 'id', description: 'Order UUID' })
  @ApiResponse({
    status: 200,
    description: 'Order with all items and voucher info',
  })
  @ApiResponse({ status: 404, description: 'Order not found' })
  getOrderById(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.ordersService.getOrderById(user.sub, id);
  }

  @Get(':orderId/track')
  @ApiOperation({
    summary: 'Track order status with timeline',
    description: 'Reads from Redis cache first, falls back to DB.',
  })
  @ApiParam({ name: 'orderId', description: 'Order UUID' })
  @ApiResponse({ status: 200, description: 'Status + full timeline of steps' })
  trackOrder(
    @CurrentUser() user: JwtPayload,
    @Param('orderId', ParseUUIDPipe) orderId: string,
  ) {
    return this.ordersService.trackOrder(user.sub, orderId);
  }
}
