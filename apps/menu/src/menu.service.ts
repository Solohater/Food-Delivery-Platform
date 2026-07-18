import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { MenuItem } from './menu-item.schema';

@Injectable()
export class MenuService {
  constructor(
    @InjectModel(MenuItem.name)
    private readonly menuItemModel: Model<MenuItem>,
  ) {}

  async create(data: Partial<MenuItem>) {
    const item = new this.menuItemModel(data);
    return item.save();
  }

  async findByRestaurant(restaurantId: number) {
    return this.menuItemModel.find({ restaurantId }).sort({ name: 1 }).exec();
  }

  async findById(id: string) {
    const item = await this.menuItemModel.findById(id).exec();
    if (!item) throw new NotFoundException('Menu item not found');
    return item;
  }

  async findByCategory(restaurantId: number, categoryId: number) {
    return this.menuItemModel.find({ restaurantId, categoryId }).sort({ name: 1 }).exec();
  }

  async update(id: string, data: Partial<MenuItem>) {
    const item = await this.menuItemModel.findByIdAndUpdate(id, data, { new: true }).exec();
    if (!item) throw new NotFoundException('Menu item not found');
    return item;
  }

  async toggleAvailability(id: string) {
    const item = await this.findById(id);
    item.isAvailable = !item.isAvailable;
    return item.save();
  }

  async remove(id: string) {
    const item = await this.findById(id);
    return this.menuItemModel.findByIdAndDelete(id).exec();
  }
}
