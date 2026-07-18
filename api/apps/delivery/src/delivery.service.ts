import { Injectable, NotFoundException, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ClientProxy } from '@nestjs/microservices';
import { Delivery, DeliveryStatus } from './delivery.entity';
import { Driver } from './driver.entity';

@Injectable()
export class DeliveryService {
  constructor(
    @InjectRepository(Delivery)
    private readonly deliveryRepo: Repository<Delivery>,
    @InjectRepository(Driver)
    private readonly driverRepo: Repository<Driver>,
    @Inject('RABBITMQ_SERVICE')
    private readonly client: ClientProxy,
  ) {}

  async assignDriver(orderId: number, data: {
    pickupStreet: string; pickupCity: string;
    deliveryStreet: string; deliveryCity: string;
    pickupLatitude?: number; pickupLongitude?: number;
    deliveryLatitude?: number; deliveryLongitude?: number;
  }) {
    const availableDriver = await this.driverRepo.findOne({ where: { isAvailable: true } });
    if (!availableDriver) throw new NotFoundException('No available drivers');

    const delivery = this.deliveryRepo.create({
      orderId,
      driverId: availableDriver.id,
      ...data,
      status: DeliveryStatus.ASSIGNED,
    });

    const saved = await this.deliveryRepo.save(delivery);

    availableDriver.isAvailable = false;
    await this.driverRepo.save(availableDriver);

    this.client.emit('delivery.assigned', {
      deliveryId: saved.id,
      orderId: saved.orderId,
      driverId: saved.driverId,
      timestamp: new Date(),
    });

    return saved;
  }

  async updateStatus(id: number, status: DeliveryStatus) {
    const delivery = await this.findById(id);
    delivery.status = status;

    if (status === DeliveryStatus.PICKED_UP) delivery.startedAt = new Date();
    if (status === DeliveryStatus.DELIVERED) {
      delivery.completedAt = new Date();
      const driver = await this.driverRepo.findOne({ where: { id: delivery.driverId } });
      if (driver) {
        driver.isAvailable = true;
        await this.driverRepo.save(driver);
      }
      this.client.emit('order.delivered', {
        deliveryId: delivery.id,
        orderId: delivery.orderId,
        timestamp: new Date(),
      });
    }

    return this.deliveryRepo.save(delivery);
  }

  async findById(id: number) {
    const delivery = await this.deliveryRepo.findOne({ where: { id }, relations: ['driver'] });
    if (!delivery) throw new NotFoundException('Delivery not found');
    return delivery;
  }

  async findByOrder(orderId: number) {
    return this.deliveryRepo.findOne({ where: { orderId }, relations: ['driver'] });
  }

  async findActiveDeliveries() {
    return this.deliveryRepo.find({
      where: { status: DeliveryStatus.ASSIGNED },
      relations: ['driver'],
      order: { createdAt: 'DESC' },
    });
  }

  async registerDriver(data: Partial<Driver>) {
    const existing = await this.driverRepo.findOne({ where: { userId: data.userId } });
    if (existing) return existing;
    const driver = this.driverRepo.create(data);
    return this.driverRepo.save(driver);
  }

  async getAvailableDrivers() {
    return this.driverRepo.find({ where: { isAvailable: true } });
  }
}
