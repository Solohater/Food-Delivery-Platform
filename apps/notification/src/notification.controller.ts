import { Controller } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { NotificationService } from './notification.service';

@Controller()
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @EventPattern('order.created')
  handleOrderCreated(@Payload() data: any) {
    this.notificationService.sendOrderConfirmation(data);
  }

  @EventPattern('payment.processed')
  handlePaymentProcessed(@Payload() data: any) {
    this.notificationService.sendPaymentNotification(data);
  }

  @EventPattern('payment.refunded')
  handlePaymentRefunded(@Payload() data: any) {
    this.notificationService.sendRefundNotification(data);
  }

  @EventPattern('delivery.assigned')
  handleDeliveryAssigned(@Payload() data: any) {
    this.notificationService.sendDeliveryNotification(data);
  }

  @EventPattern('order.delivered')
  handleOrderDelivered(@Payload() data: any) {
    this.notificationService.sendOrderDeliveredNotification(data);
  }
}
