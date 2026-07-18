import { Injectable, NotFoundException, Inject, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import Redis from 'ioredis';
import { UserProfile } from './user-profile.entity';
import { Address } from './address.entity';

const CACHE_TTL = 300;

@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);

  constructor(
    @InjectRepository(UserProfile)
    private readonly profileRepo: Repository<UserProfile>,
    @InjectRepository(Address)
    private readonly addressRepo: Repository<Address>,
    @Inject('REDIS_CLIENT')
    private readonly redis: Redis,
  ) {}

  async createProfile(userId: number) {
    const existing = await this.profileRepo.findOne({ where: { userId } });
    if (existing) return existing;

    const profile = this.profileRepo.create({ userId });
    const saved = await this.profileRepo.save(profile);
    await this.cacheSet(`profile:${userId}`, saved);
    return saved;
  }

  async getProfile(userId: number) {
    const cached = await this.cacheGet(`profile:${userId}`);
    if (cached) {
      this.logger.log(`Cache HIT for profile:${userId}`);
      return cached;
    }

    this.logger.log(`Cache MISS for profile:${userId}, querying DB`);
    const profile = await this.profileRepo.findOne({
      where: { userId },
      relations: ['addresses'],
    });
    if (!profile) throw new NotFoundException('Profile not found');

    await this.cacheSet(`profile:${userId}`, profile);
    return profile;
  }

  async updateProfile(userId: number, data: Partial<UserProfile>) {
    const profile = await this.profileRepo.findOne({ where: { userId } });
    if (!profile) throw new NotFoundException('Profile not found');
    Object.assign(profile, data);
    const saved = await this.profileRepo.save(profile);
    await this.cacheSet(`profile:${userId}`, saved);
    return saved;
  }

  async addAddress(userId: number, addressData: Partial<Address>) {
    const profile = await this.profileRepo.findOne({ where: { userId } });
    if (!profile) throw new NotFoundException('Profile not found');

    const address = this.addressRepo.create({ ...addressData, userProfile: profile });
    const saved = await this.addressRepo.save(address);
    await this.redis.del(`profile:${userId}`);
    return saved;
  }

  async getAddresses(userId: number) {
    const profile = await this.profileRepo.findOne({ where: { userId } });
    if (!profile) throw new NotFoundException('Profile not found');
    return this.addressRepo.find({ where: { userProfile: { id: profile.id } } });
  }

  private async cacheGet(key: string): Promise<any | null> {
    try {
      const data = await this.redis.get(key);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  }

  private async cacheSet(key: string, value: any): Promise<void> {
    try {
      await this.redis.setex(key, CACHE_TTL, JSON.stringify(value));
    } catch (e) {
      this.logger.warn(`Redis set failed: ${e.message}`);
    }
  }
}
