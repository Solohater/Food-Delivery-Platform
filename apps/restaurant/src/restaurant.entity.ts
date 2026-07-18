import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { Category } from './category.entity';

export enum CuisineType {
  ITALIAN = 'italian',
  CHINESE = 'chinese',
  MEXICAN = 'mexican',
  JAPANESE = 'japanese',
  AMERICAN = 'american',
  INDIAN = 'indian',
  OTHER = 'other',
}

@Entity()
export class Restaurant {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ nullable: true })
  description: string;

  @Column({ type: 'enum', enum: CuisineType, default: CuisineType.OTHER })
  cuisineType: CuisineType;

  @Column({ nullable: true })
  phone: string;

  @Column({ nullable: true })
  email: string;

  @Column({ nullable: true })
  street: string;

  @Column({ nullable: true })
  city: string;

  @Column({ nullable: true })
  state: string;

  @Column({ nullable: true })
  zipCode: string;

  @Column({ default: true })
  isActive: boolean;

  @Column({ nullable: true })
  openingTime: string;

  @Column({ nullable: true })
  closingTime: string;

  @OneToMany(() => Category, (category) => category.restaurant, { cascade: true })
  categories: Category[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
