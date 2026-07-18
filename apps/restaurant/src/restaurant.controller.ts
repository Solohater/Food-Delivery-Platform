import { Controller, Get, Post, Patch, Delete, Body, Param, Query } from '@nestjs/common';
import { RestaurantService } from './restaurant.service';

@Controller('restaurants')
export class RestaurantController {
  constructor(private readonly restaurantService: RestaurantService) {}

  @Post()
  create(@Body() data: any) {
    return this.restaurantService.create(data);
  }

  @Get()
  findAll(@Query('cuisine') cuisine?: string) {
    if (cuisine) return this.restaurantService.findByCuisine(cuisine);
    return this.restaurantService.findAll();
  }

  @Get(':id')
  findById(@Param('id') id: string) {
    return this.restaurantService.findById(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() data: any) {
    return this.restaurantService.update(+id, data);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.restaurantService.remove(+id);
  }

  @Post(':id/categories')
  addCategory(@Param('id') id: string, @Body() data: any) {
    return this.restaurantService.addCategory(+id, data);
  }

  @Get(':id/categories')
  getCategories(@Param('id') id: string) {
    return this.restaurantService.getCategories(+id);
  }
}
