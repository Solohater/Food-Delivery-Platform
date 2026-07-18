import { Controller, Get, Post, Patch, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { RestaurantService } from './restaurant.service';
import { CreateRestaurantDto } from './dto/create-restaurant.dto';
import { UpdateRestaurantDto } from './dto/update-restaurant.dto';
import { CreateCategoryDto } from './dto/create-category.dto';
import { JwtAuthGuard } from '@libs/common';

@UseGuards(JwtAuthGuard)
@Controller('restaurants')
export class RestaurantController {
  constructor(private readonly restaurantService: RestaurantService) {}

  @Post()
  create(@Body() dto: CreateRestaurantDto) {
    return this.restaurantService.create(dto);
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
  update(@Param('id') id: string, @Body() dto: UpdateRestaurantDto) {
    return this.restaurantService.update(+id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.restaurantService.remove(+id);
  }

  @Post(':id/categories')
  addCategory(@Param('id') id: string, @Body() dto: CreateCategoryDto) {
    return this.restaurantService.addCategory(+id, dto);
  }

  @Get(':id/categories')
  getCategories(@Param('id') id: string) {
    return this.restaurantService.getCategories(+id);
  }
}
