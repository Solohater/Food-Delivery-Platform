import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { PaymentService } from './payment.service';

@Controller('payments')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post('process')
  process(@Body() data: { orderId: number; userId: number; amount: number; method?: string }) {
    return this.paymentService.process(data.orderId, data.userId, data.amount, data.method);
  }

  @Get('order/:orderId')
  findByOrder(@Param('orderId') orderId: string) {
    return this.paymentService.findByOrder(+orderId);
  }

  @Get(':id')
  findById(@Param('id') id: string) {
    return this.paymentService.findById(+id);
  }

  @Post(':id/refund')
  refund(@Param('id') id: string) {
    return this.paymentService.refund(+id);
  }
}
