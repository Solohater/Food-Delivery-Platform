import { Controller, Get, Post, Patch, Body, Param } from '@nestjs/common';
import { DeliveryService } from './delivery.service';
import { DeliveryStatus } from './delivery.entity';

@Controller('delivery')
export class DeliveryController {
  constructor(private readonly deliveryService: DeliveryService) {}

  @Post('assign/:orderId')
  assignDriver(@Param('orderId') orderId: string, @Body() data: any) {
    return this.deliveryService.assignDriver(+orderId, data);
  }

  @Patch(':id/status')
  updateStatus(@Param('id') id: string, @Body('status') status: DeliveryStatus) {
    return this.deliveryService.updateStatus(+id, status);
  }

  @Get(':id')
  findById(@Param('id') id: string) {
    return this.deliveryService.findById(+id);
  }

  @Get('order/:orderId')
  findByOrder(@Param('orderId') orderId: string) {
    return this.deliveryService.findByOrder(+orderId);
  }

  @Get('active')
  findActive() {
    return this.deliveryService.findActiveDeliveries();
  }

  @Post('drivers')
  registerDriver(@Body() data: any) {
    return this.deliveryService.registerDriver(data);
  }

  @Get('drivers/available')
  getAvailableDrivers() {
    return this.deliveryService.getAvailableDrivers();
  }
}
