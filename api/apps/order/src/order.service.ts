import { Injectable, Inject, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ClientProxy } from '@nestjs/microservices';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { Order, OrderStatus } from './order.entity';
import { OrderItem } from './order-item.entity';
import { CreateOrderDto } from './dto/create-order.dto';

@Injectable()
export class OrderService {
  constructor(
    @InjectRepository(Order)
    private readonly orderRepo: Repository<Order>,
    @InjectRepository(OrderItem)
    private readonly orderItemRepo: Repository<OrderItem>,
    @Inject('RABBITMQ_SERVICE')
    private readonly client: ClientProxy,
    private readonly httpService: HttpService,
  ) {}

  async create(dto: CreateOrderDto, token?: string) {
    try {
      await firstValueFrom(
        this.httpService.get(`http://localhost:3002/users/${dto.userId}/profile`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        }),
      );
    } catch {
      throw new BadRequestException(`User ${dto.userId} not found`);
    }

    const totalAmount = dto.items.reduce((sum, item) => sum + item.price * item.quantity, 0);

    const order = this.orderRepo.create({
      userId: dto.userId,
      restaurantId: dto.restaurantId,
      totalAmount,
      status: OrderStatus.PENDING,
    });

    const savedOrder = await this.orderRepo.save(order);

    const items = dto.items.map((item) =>
      this.orderItemRepo.create({ ...item, order: savedOrder }),
    );
    savedOrder.items = await this.orderItemRepo.save(items);

    this.client.emit('order.created', {
      orderId: savedOrder.id,
      userId: savedOrder.userId,
      totalAmount: savedOrder.totalAmount,
      timestamp: new Date(),
    });

    return savedOrder;
  }

  async findById(id: number) {
    const order = await this.orderRepo.findOne({
      where: { id },
      relations: ['items'],
    });
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  async findByUser(userId: number) {
    return this.orderRepo.find({
      where: { userId },
      relations: ['items'],
      order: { createdAt: 'DESC' },
    });
  }

  async updateStatus(id: number, status: OrderStatus) {
    const order = await this.findById(id);
    order.status = status;
    return this.orderRepo.save(order);
  }
}
