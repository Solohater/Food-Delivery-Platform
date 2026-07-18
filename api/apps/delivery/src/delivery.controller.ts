import { Controller, Get, Post, Patch, Body, Param, UseGuards } from '@nestjs/common';
import { DeliveryService } from './delivery.service';
import { AssignDeliveryDto } from './dto/assign-delivery.dto';
import { UpdateDeliveryStatusDto } from './dto/update-delivery-status.dto';
import { RegisterDriverDto } from './dto/register-driver.dto';
import { JwtAuthGuard } from '@libs/common';

@UseGuards(JwtAuthGuard)
@Controller('delivery')
export class DeliveryController {
  constructor(private readonly deliveryService: DeliveryService) {}

  @Post('assign/:orderId')
  assignDriver(@Param('orderId') orderId: string, @Body() dto: AssignDeliveryDto) {
    return this.deliveryService.assignDriver(+orderId, dto);
  }

  @Patch(':id/status')
  updateStatus(@Param('id') id: string, @Body() dto: UpdateDeliveryStatusDto) {
    return this.deliveryService.updateStatus(+id, dto.status);
  }

  @Get('active')
  findActive() {
    return this.deliveryService.findActiveDeliveries();
  }

  @Post('drivers')
  registerDriver(@Body() dto: RegisterDriverDto) {
    return this.deliveryService.registerDriver(dto);
  }

  @Get('drivers/available')
  getAvailableDrivers() {
    return this.deliveryService.getAvailableDrivers();
  }

  @Get('order/:orderId')
  findByOrder(@Param('orderId') orderId: string) {
    return this.deliveryService.findByOrder(+orderId);
  }

  @Get(':id')
  findById(@Param('id') id: string) {
    return this.deliveryService.findById(+id);
  }
}
