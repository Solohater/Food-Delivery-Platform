import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  async sendOrderConfirmation(data: { orderId: number; userId: number; totalAmount: number }) {
    this.logger.log(`[EMAIL] Order #${data.orderId} confirmed for user #${data.userId}. Total: $${data.totalAmount}`);
  }

  async sendPaymentNotification(data: { paymentId: number; orderId: number; status: string; amount: number }) {
    this.logger.log(`[EMAIL] Payment #${data.paymentId} for order #${data.orderId}: ${data.status} ($${data.amount})`);
  }

  async sendRefundNotification(data: { paymentId: number; orderId: number }) {
    this.logger.log(`[EMAIL] Refund issued for payment #${data.paymentId} on order #${data.orderId}`);
  }

  async sendDeliveryNotification(data: { deliveryId: number; orderId: number; driverId: number }) {
    this.logger.log(`[EMAIL] Delivery #${data.deliveryId} assigned for order #${data.orderId} to driver #${data.driverId}`);
  }

  async sendOrderDeliveredNotification(data: { deliveryId: number; orderId: number }) {
    this.logger.log(`[EMAIL] Order #${data.orderId} has been delivered (delivery #${data.deliveryId})`);
  }
}
