import { Injectable, NotFoundException, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ClientProxy } from '@nestjs/microservices';
import { Payment, PaymentStatus } from './payment.entity';

@Injectable()
export class PaymentService {
  constructor(
    @InjectRepository(Payment)
    private readonly paymentRepo: Repository<Payment>,
    @Inject('RABBITMQ_SERVICE')
    private readonly client: ClientProxy,
  ) {}

  async process(orderId: number, userId: number, amount: number, method?: string) {
    const payment = this.paymentRepo.create({
      orderId,
      userId,
      amount,
      paymentMethod: method || 'card',
      transactionId: `txn_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    });

    const mockSuccess = Math.random() > 0.1;
    payment.status = mockSuccess ? PaymentStatus.COMPLETED : PaymentStatus.FAILED;
    const saved = await this.paymentRepo.save(payment);

    this.client.emit('payment.processed', {
      paymentId: saved.id,
      orderId: saved.orderId,
      userId: saved.userId,
      amount: saved.amount,
      status: saved.status,
      timestamp: new Date(),
    });

    return saved;
  }

  async findByOrder(orderId: number) {
    return this.paymentRepo.findOne({ where: { orderId } });
  }

  async findById(id: number) {
    const payment = await this.paymentRepo.findOne({ where: { id } });
    if (!payment) throw new NotFoundException('Payment not found');
    return payment;
  }

  async refund(id: number) {
    const payment = await this.findById(id);
    payment.status = PaymentStatus.REFUNDED;
    const saved = await this.paymentRepo.save(payment);

    this.client.emit('payment.refunded', {
      paymentId: saved.id,
      orderId: saved.orderId,
      timestamp: new Date(),
    });

    return saved;
  }
}
