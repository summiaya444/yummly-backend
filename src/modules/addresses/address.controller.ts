import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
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
import { AddressesService } from './address.service';
import { CreateAddressDto, UpdateAddressDto } from './address.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { JwtPayload } from '../../common/interfaces/jwt-payload.interface';

@ApiTags('Addresses')
@ApiBearerAuth()
@Controller('addresses')
@UseGuards(JwtAuthGuard)
export class AddressesController {
  constructor(private readonly addressesService: AddressesService) {}

  // GET /addresses
  @Get()
  @ApiOperation({ summary: 'Get all saved addresses for the logged-in user' })
  @ApiResponse({ status: 200, description: 'List of addresses, default first' })
  getAddresses(@CurrentUser() user: JwtPayload) {
    return this.addressesService.getAddresses(user.sub);
  }

  // POST /addresses
  @Post()
  @ApiOperation({ summary: 'Save a new delivery address' })
  @ApiResponse({ status: 201, description: 'Address created' })
  createAddress(
    @CurrentUser() user: JwtPayload,
    @Body() dto: CreateAddressDto,
  ) {
    return this.addressesService.createAddress(user.sub, dto);
  }

  // PATCH /addresses/:id
  @Patch(':id')
  @ApiOperation({ summary: 'Update an existing address' })
  @ApiParam({ name: 'id', description: 'Address UUID' })
  @ApiResponse({ status: 200, description: 'Address updated' })
  @ApiResponse({ status: 404, description: 'Address not found' })
  updateAddress(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateAddressDto,
  ) {
    return this.addressesService.updateAddress(user.sub, id, dto);
  }

  // DELETE /addresses/:id
  @Delete(':id')
  @ApiOperation({
    summary: 'Delete an address (auto-promotes next as default)',
  })
  @ApiParam({ name: 'id', description: 'Address UUID' })
  @ApiResponse({ status: 200, description: 'Address deleted' })
  @ApiResponse({ status: 404, description: 'Address not found' })
  deleteAddress(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.addressesService.deleteAddress(user.sub, id);
  }

  // PATCH /addresses/:id/default
  @Patch(':id/default')
  @ApiOperation({ summary: 'Set an address as the default delivery address' })
  @ApiParam({ name: 'id', description: 'Address UUID' })
  @ApiResponse({ status: 200, description: 'Default address updated' })
  @ApiResponse({ status: 400, description: 'Already the default address' })
  setDefault(
    @CurrentUser() user: JwtPayload,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.addressesService.setDefault(user.sub, id);
  }
}
