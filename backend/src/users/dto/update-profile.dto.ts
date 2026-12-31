import { Transform } from 'class-transformer';
import {
  IsOptional,
  IsString,
  Matches,
  MinLength,
  ValidateIf,
} from 'class-validator';
import {
  normalizeVnPhone,
  VN_PHONE_MSG,
  VN_PHONE_REGEX,
} from '../../auth/dto/register.dto';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'Họ tên phải có ít nhất 2 ký tự' })
  name?: string;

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
