import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne } from 'typeorm';
import { Driver } from './driver.entity';

export enum DeliveryStatus {
  ASSIGNED = 'assigned',
  PICKED_UP = 'picked_up',
  IN_TRANSIT = 'in_transit',
  DELIVERED = 'delivered',
}

@Entity()
export class Delivery {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  orderId: number;

  @Column({ nullable: true })
  driverId: number;

  @Column({ type: 'enum', enum: DeliveryStatus, default: DeliveryStatus.ASSIGNED })
  status: DeliveryStatus;

  @Column()
  pickupStreet: string;

  @Column()
  pickupCity: string;

  @Column()
  deliveryStreet: string;

  @Column()
  deliveryCity: string;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  pickupLatitude: number;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  pickupLongitude: number;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  deliveryLatitude: number;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  deliveryLongitude: number;

  @Column({ nullable: true })
  startedAt: Date;

  @Column({ nullable: true })
  completedAt: Date;

  @ManyToOne(() => Driver, (driver) => driver.deliveries, { nullable: true })
  driver: Driver;

  @CreateDateColumn()
  createdAt: Date;
}
