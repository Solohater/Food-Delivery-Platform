import { Module, Global } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import Redis from 'ioredis';
import { UserController } from './user.controller';
import { UserService } from './user.service';
import { UserProfile } from './user-profile.entity';
import { Address } from './address.entity';

@Global()
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),
    TypeOrmModule.forRootAsync({
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get('DB_HOST', 'localhost'),
        port: config.get('DB_PORT', 5433),
        username: config.get('DB_USER', 'food_delivery'),
        password: config.get('DB_PASS', 'food_delivery_pass'),
        database: config.get('DB_NAME', 'food_delivery'),
        entities: [UserProfile, Address],
        synchronize: true,
      }),
      inject: [ConfigService],
    }),
    TypeOrmModule.forFeature([UserProfile, Address]),
  ],
  controllers: [UserController],
  providers: [
    UserService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    {
      provide: 'REDIS_CLIENT',
      useFactory: () => {
        const redis = new Redis({ host: '127.0.0.1', port: 6379 });
        return redis;
      },
    },
  ],
  exports: ['REDIS_CLIENT'],
})
export class UserModule {}
