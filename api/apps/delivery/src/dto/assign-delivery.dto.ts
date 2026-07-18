import { IsString, IsOptional, IsNumber, MinLength } from 'class-validator';

export class AssignDeliveryDto {
  @IsString()
  @MinLength(1)
  pickupStreet: string;

  @IsString()
  @MinLength(1)
  pickupCity: string;

  @IsString()
  @MinLength(1)
  deliveryStreet: string;

  @IsString()
  @MinLength(1)
  deliveryCity: string;

  @IsOptional()
  @IsNumber()
  pickupLatitude?: number;

  @IsOptional()
  @IsNumber()
  pickupLongitude?: number;

  @IsOptional()
  @IsNumber()
  deliveryLatitude?: number;

  @IsOptional()
  @IsNumber()
  deliveryLongitude?: number;
}
