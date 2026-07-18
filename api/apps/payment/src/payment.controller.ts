import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { PaymentService } from './payment.service';
import { ProcessPaymentDto } from './dto/process-payment.dto';
import { JwtAuthGuard } from '@libs/common';

@UseGuards(JwtAuthGuard)
@Controller('payments')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post('process')
  process(@Body() dto: ProcessPaymentDto) {
    return this.paymentService.process(dto.orderId, dto.userId, dto.amount, dto.method);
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
