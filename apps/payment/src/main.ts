import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { PaymentModule } from './payment.module';

async function bootstrap() {
  const app = await NestFactory.create(PaymentModule);
  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
  await app.listen(3007);
  console.log('Payment Service running on http://localhost:3007');
}
bootstrap();
