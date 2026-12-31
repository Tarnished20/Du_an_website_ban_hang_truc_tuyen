import { DressStyle } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class ProductVariantDto {
  @IsString()
  colorName: string;

  @IsString()
  colorCode: string;

  @IsString()
  size: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  stock: number;
}

export class CreateProductDto {
  @IsString()
  @MinLength(2, { message: 'Tên sản phẩm phải có ít nhất 2 ký tự' })
  title: string;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @Type(() => Number)
  @IsInt()
  @Min(1000, { message: 'Giá sản phẩm phải tối thiểu 1.000 ₫' })
  price: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(99)
  discountPercentage?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  discountAmount?: number;

  @IsOptional()
  @IsEnum(DressStyle)
  dressStyle?: DressStyle;

  @IsOptional()
  @IsBoolean()
  isNewArrival?: boolean;

  @IsOptional()
  @IsBoolean()
  isBestSeller?: boolean;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsString({ message: 'Đường dẫn ảnh chính là bắt buộc' })
  srcUrl: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  gallery?: string[];

  @IsOptional()
  @IsString()
  material?: string;

  @IsOptional()
  @IsString()
  careInstructions?: string;

  @IsOptional()
  @IsString()
  fitType?: string;

  @IsOptional()
  @IsString()
  pattern?: string;

  @Type(() => Number)
  @IsInt()
  categoryId: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductVariantDto)
  variants?: ProductVariantDto[];
}
