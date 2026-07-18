import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DeliveryModule } from './delivery.module';

async function bootstrap() {
  const app = await NestFactory.create(DeliveryModule);
  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
  await app.listen(3008);
  console.log('Delivery Service running on http://localhost:3008');
}
bootstrap();
