import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { MenuModule } from './menu.module';

async function bootstrap() {
  const app = await NestFactory.create(MenuModule);
  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
  await app.listen(3006);
  console.log('Menu Service running on http://localhost:3006');
}
bootstrap();
