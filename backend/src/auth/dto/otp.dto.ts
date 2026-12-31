import { IsEmail, IsString, Length, MinLength } from 'class-validator';

export class VerifyOtpDto {
  @IsEmail({}, { message: 'Email không hợp lệ' })
  email: string;

  @IsString()
  @Length(6, 8, { message: 'Mã OTP phải có 6 chữ số' })
  otp: string;
}

export class ResendOtpDto {
  @IsEmail({}, { message: 'Email không hợp lệ' })
  email: string;
}

export class ForgotPasswordDto {
  @IsEmail({}, { message: 'Email không hợp lệ' })
  email: string;
}

export class ResetPasswordDto {
  @IsEmail({}, { message: 'Email không hợp lệ' })
  email: string;

  @IsString()
  @Length(6, 8, { message: 'Mã OTP phải có 6 chữ số' })
  otp: string;

  @IsString()
  @MinLength(6, { message: 'Mật khẩu mới phải có ít nhất 6 ký tự' })
  newPassword: string;
}
