import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  async sendOrderConfirmation(data: { orderId: number; userId: number; totalAmount: number }) {
    this.logger.log(`[EMAIL] Order #${data.orderId} confirmed for user #${data.userId}. Total: $${data.totalAmount}`);
  }
}
