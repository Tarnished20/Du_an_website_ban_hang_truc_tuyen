import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsOptional,
  IsString,
  Matches,
  MinLength,
  ValidateIf,
} from 'class-validator';

export const VN_PHONE_REGEX = /^(?:\+84|84|0)[1-9]\d{8}$/;
export const VN_PHONE_MSG =
  'Số điện thoại Việt Nam không hợp lệ (ví dụ: 0912345678 hoặc +84912345678)';

export function normalizeVnPhone(raw: string): string {
  const cleaned = raw.replace(/[\s.-]/g, '');
  if (cleaned.startsWith('+84')) return cleaned;
  if (cleaned.startsWith('84') && cleaned.length === 11) {
    return `+${cleaned}`;
  }
  if (cleaned.startsWith('0') && cleaned.length === 10) {
    return `+84${cleaned.slice(1)}`;
  }
  return cleaned;
}

export class RegisterDto {
  @IsString({ message: 'Họ tên phải là chuỗi ký tự' })
  @MinLength(2, { message: 'Họ tên phải có ít nhất 2 ký tự' })
  name: string;

  @IsEmail({}, { message: 'Email không hợp lệ' })
  email: string;

  @IsString()
  @MinLength(6, { message: 'Mật khẩu phải có ít nhất 6 ký tự' })
  password: string;

  @IsOptional()
  @Transform(({ value }) => {
    if (typeof value !== 'string') return value;
    const trimmed = value.trim();
    if (!trimmed) return undefined;
    return normalizeVnPhone(trimmed);
  })
  @ValidateIf((o) => o.phone !== undefined)
  @Matches(VN_PHONE_REGEX, { message: VN_PHONE_MSG })
  phone?: string;

  @IsOptional()
  @IsString()
  address?: string;
}
