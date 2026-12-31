import { PaymentMethod } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import {
  normalizeVnPhone,
  VN_PHONE_MSG,
  VN_PHONE_REGEX,
} from '../../auth/dto/register.dto';

export class OrderItemInputDto {
  @Type(() => Number)
  @IsInt()
  productId: number;

  @IsString()
  colorName: string;

  @IsString()
  size: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantity: number;
}

export class CreateOrderDto {
  @IsString()
  @MinLength(2, { message: 'Tên người nhận phải có ít nhất 2 ký tự' })
  recipientName: string;

  @IsString()
  @Transform(({ value }) =>
    typeof value === 'string' ? normalizeVnPhone(value.trim()) : value,
  )
  @Matches(VN_PHONE_REGEX, { message: VN_PHONE_MSG })
  recipientPhone: string;

  @IsString()
  @MinLength(5, { message: 'Vui lòng nhập địa chỉ giao hàng đầy đủ' })
  shippingAddress: string;

  @IsOptional()
  @IsString()
  note?: string;

  @IsOptional()
  @IsString()
  voucherCode?: string;

  @IsEnum(PaymentMethod)
  paymentMethod: PaymentMethod;

  @IsOptional()
  @IsBoolean()
  clearCart?: boolean = true;

  @IsArray()
  @ArrayMinSize(1, { message: 'Đơn hàng phải có ít nhất 1 sản phẩm' })
  @ValidateNested({ each: true })
  @Type(() => OrderItemInputDto)
  items: OrderItemInputDto[];
}
