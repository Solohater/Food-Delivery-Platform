import { IsNumber, IsOptional, IsString } from 'class-validator';

export class RegisterDriverDto {
  @IsNumber()
  userId: number;

  @IsOptional()
  @IsString()
  vehicleType?: string;

  @IsOptional()
  @IsString()
  phone?: string;
}
