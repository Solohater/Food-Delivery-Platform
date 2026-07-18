import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { OrderModule } from './order.module';

async function bootstrap() {
  const app = await NestFactory.create(OrderModule);
  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
  await app.listen(3003);
  console.log('Order Service running on http://localhost:3003');
}
bootstrap();
