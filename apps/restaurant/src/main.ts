import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { RestaurantModule } from './restaurant.module';

async function bootstrap() {
  const app = await NestFactory.create(RestaurantModule);
  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
  await app.listen(3005);
  console.log('Restaurant Service running on http://localhost:3005');
}
bootstrap();
