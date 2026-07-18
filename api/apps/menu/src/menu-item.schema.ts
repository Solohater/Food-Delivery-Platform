import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class MenuItem extends Document {
  @Prop({ required: true })
  restaurantId: number;

  @Prop({ default: null })
  categoryId: number;

  @Prop({ required: true })
  name: string;

  @Prop({ default: '' })
  description: string;

  @Prop({ required: true })
  price: number;

  @Prop({ default: '' })
  imageUrl: string;

  @Prop({ default: true })
  isAvailable: boolean;

  @Prop({ default: 0 })
  prepTime: number;
}

export const MenuItemSchema = SchemaFactory.createForClass(MenuItem);
MenuItemSchema.index({ restaurantId: 1 });
MenuItemSchema.index({ restaurantId: 1, categoryId: 1 });
