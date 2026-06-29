import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { NotificationModule } from './notification.module';

async function bootstrap() {
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    NotificationModule,
    {
      transport: Transport.RMQ,
      options: {
        urls: ['amqp://food_delivery:food_delivery_pass@localhost:5672'],
        queue: 'order.events',
        queueOptions: { durable: true },
      },
    },
  );

  await app.listen();
  console.log('Notification Service is listening for RabbitMQ events...');
}
bootstrap();
