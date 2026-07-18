import { Controller, Get, Post, Patch, Body, Param, UseGuards } from '@nestjs/common';
import { UserService } from './user.service';
import { JwtAuthGuard } from '@libs/common';

@UseGuards(JwtAuthGuard)
@Controller('users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Post(':userId/profile')
  createProfile(@Param('userId') userId: string) {
    return this.userService.createProfile(+userId);
  }

  @Get(':userId/profile')
  getProfile(@Param('userId') userId: string) {
    return this.userService.getProfile(+userId);
  }

  @Patch(':userId/profile')
  updateProfile(@Param('userId') userId: string, @Body() data: any) {
    return this.userService.updateProfile(+userId, data);
  }

  @Post(':userId/addresses')
  addAddress(@Param('userId') userId: string, @Body() addressData: any) {
    return this.userService.addAddress(+userId, addressData);
  }

  @Get(':userId/addresses')
  getAddresses(@Param('userId') userId: string) {
    return this.userService.getAddresses(+userId);
  }
}
