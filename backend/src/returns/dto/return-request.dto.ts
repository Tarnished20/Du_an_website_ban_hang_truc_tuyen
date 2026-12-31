import { ReturnStatus, ReturnType } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';

export class CreateReturnRequestDto {
  @Type(() => Number)
  @IsInt()
  orderId: number;

  @Type(() => Number)
  @IsInt()
  orderItemId: number;

  @IsString()
  productTitle: string;

  @IsString()
  colorName: string;

  @IsString()
  size: string;

  @IsEnum(ReturnType)
  type: ReturnType;

  @IsString()
  @MinLength(3, { message: 'Vui lòng chọn hoặc nhập lý do hoàn/đổi' })
  reason: string;

  @IsString()
  @MinLength(10, { message: 'Mô tả chi tiết phải có ít nhất 10 ký tự' })
  description: string;

  @IsOptional()
  @IsString()
  imageUrl?: string;
}

export class UpdateReturnStatusDto {
  @IsEnum(ReturnStatus)
  status: ReturnStatus;

  @IsOptional()
  @IsString()
  adminNote?: string;
}
