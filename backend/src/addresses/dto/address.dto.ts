import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsOptional,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';
import {
  normalizeVnPhone,
  VN_PHONE_MSG,
  VN_PHONE_REGEX,
} from '../../auth/dto/register.dto';

export class CreateAddressDto {
  @IsOptional()
  @IsString()
  label?: string;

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
  addressLine: string;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}

export class UpdateAddressDto {
  @IsOptional()
  @IsString()
  label?: string;

  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'Tên người nhận phải có ít nhất 2 ký tự' })
  recipientName?: string;

  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value !== 'string') return value;
    const trimmed = value.trim();
    return trimmed ? normalizeVnPhone(trimmed) : undefined;
  })
  @Matches(VN_PHONE_REGEX, { message: VN_PHONE_MSG })
  recipientPhone?: string;

  @IsOptional()
  @IsString()
  @MinLength(5, { message: 'Vui lòng nhập địa chỉ giao hàng đầy đủ' })
  addressLine?: string;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}
