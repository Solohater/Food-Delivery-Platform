import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Restaurant } from './restaurant.entity';
import { Category } from './category.entity';

@Injectable()
export class RestaurantService {
  constructor(
    @InjectRepository(Restaurant)
    private readonly restaurantRepo: Repository<Restaurant>,
    @InjectRepository(Category)
    private readonly categoryRepo: Repository<Category>,
  ) {}

  async create(data: Partial<Restaurant>) {
    const restaurant = this.restaurantRepo.create(data);
    return this.restaurantRepo.save(restaurant);
  }

  async findAll() {
    return this.restaurantRepo.find({ relations: ['categories'], order: { name: 'ASC' } });
  }

  async findById(id: number) {
    const restaurant = await this.restaurantRepo.findOne({
      where: { id },
      relations: ['categories'],
    });
    if (!restaurant) throw new NotFoundException('Restaurant not found');
    return restaurant;
  }

  async findByCuisine(cuisineType: string) {
    return this.restaurantRepo.find({
      where: { cuisineType: cuisineType as any },
      relations: ['categories'],
    });
  }

  async update(id: number, data: Partial<Restaurant>) {
    const restaurant = await this.findById(id);
    Object.assign(restaurant, data);
    return this.restaurantRepo.save(restaurant);
  }

  async remove(id: number) {
    const restaurant = await this.findById(id);
    return this.restaurantRepo.remove(restaurant);
  }

  async addCategory(restaurantId: number, data: Partial<Category>) {
    const restaurant = await this.findById(restaurantId);
    const category = this.categoryRepo.create({ ...data, restaurant });
    return this.categoryRepo.save(category);
  }

  async getCategories(restaurantId: number) {
    const restaurant = await this.findById(restaurantId);
    return this.categoryRepo.find({
      where: { restaurant: { id: restaurant.id } },
      order: { sortOrder: 'ASC' },
    });
  }
}
