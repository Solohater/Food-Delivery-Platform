import { Module, Global } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import Redis from 'ioredis';
import { UserController } from './user.controller';
import { UserService } from './user.service';
import { UserProfile } from './user-profile.entity';
import { Address } from './address.entity';
import { JwtStrategy } from '@libs/common';

@Global()
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),
    PassportModule,
    JwtModule.registerAsync({
      useFactory: (config: ConfigService) => ({
        secret: config.get('JWT_SECRET', 'super-secret-key'),
        signOptions: { expiresIn: '1d' },
      }),
      inject: [ConfigService],
    }),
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
    JwtStrategy,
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
