import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import {
  ForgotPasswordDto,
  ResendOtpDto,
  ResetPasswordDto,
  VerifyOtpDto,
} from './dto/otp.dto';
import { RegisterDto } from './dto/register.dto';
import { SupabaseService } from './supabase.service';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private supabaseService: SupabaseService,
  ) {}

  async register(dto: RegisterDto) {
    const email = dto.email.toLowerCase().trim();
    const existing = await this.prisma.user.findUnique({
      where: { email },
    });

    if (existing && existing.isVerified) {
      throw new ConflictException('Email này đã được đăng ký và xác minh');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    if (existing && !existing.isVerified) {
      await this.prisma.user.update({
        where: { id: existing.id },
        data: {
          name: dto.name.trim(),
          passwordHash,
          phone: dto.phone?.trim() || null,
          address: dto.address?.trim() || null,
        },
      });
    } else {
      await this.prisma.user.create({
        data: {
          name: dto.name.trim(),
          email,
          passwordHash,
          phone: dto.phone?.trim() || null,
          address: dto.address?.trim() || null,
          isVerified: false,
          isActive: true,
        },
      });
    }

    await this.supabaseService.sendEmailOtp(email, true);

    return {
      requiresOtp: true,
      email,
      message:
        'Mã OTP xác minh đã được gửi tới email của bạn. Vui lòng kiểm tra hộp thư để hoàn tất đăng ký.',
    };
  }

  async verifyRegisterOtp(dto: VerifyOtpDto) {
    const email = dto.email.toLowerCase().trim();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new NotFoundException('Không tìm thấy tài khoản đăng ký');
    }

    await this.supabaseService.verifyEmailOtp(email, dto.otp);

    const verifiedUser = await this.prisma.user.update({
      where: { id: user.id },
      data: { isVerified: true },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        address: true,
        role: true,
        isVerified: true,
        isActive: true,
        createdAt: true,
      },
    });

    const accessToken = await this.signToken(
      verifiedUser.id,
      verifiedUser.email,
      verifiedUser.role,
    );
    return {
      accessToken,
      user: verifiedUser,
    };
  }

  async resendOtp(dto: ResendOtpDto) {
    const email = dto.email.toLowerCase().trim();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new NotFoundException('Email này chưa đăng ký tài khoản');
    }

    await this.supabaseService.sendEmailOtp(email, true);
    return {
      message: 'Đã gửi lại mã OTP mới vào email của bạn.',
    };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const email = dto.email.toLowerCase().trim();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new NotFoundException('Không tìm thấy tài khoản với email này');
    }
    if (!user.isActive) {
      throw new ForbiddenException('Tài khoản của bạn đã bị khóa');
    }

    await this.supabaseService.sendEmailOtp(email, true);
    return {
      message: 'Mã OTP đặt lại mật khẩu đã được gửi tới email của bạn.',
    };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const email = dto.email.toLowerCase().trim();
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new NotFoundException('Không tìm thấy tài khoản');
    }

    await this.supabaseService.verifyEmailOtp(email, dto.otp);

    const passwordHash = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        isVerified: true,
      },
    });

    return {
      message: 'Đặt lại mật khẩu thành công. Bạn có thể đăng nhập ngay bây giờ.',
    };
  }

  async login(dto: LoginDto) {
    const email = dto.email.toLowerCase().trim();
    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw new UnauthorizedException('Email hoặc mật khẩu không chính xác');
    }

    const isMatch = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedException('Email hoặc mật khẩu không chính xác');
    }

    if (!user.isActive) {
      throw new ForbiddenException(
        'Tài khoản của bạn đã bị khóa bởi quản trị viên.',
      );
    }

    if (!user.isVerified) {
      throw new BadRequestException(
        'Tài khoản chưa xác minh email. Vui lòng xác minh OTP trước khi đăng nhập.',
      );
    }

    const accessToken = await this.signToken(user.id, user.email, user.role);
    return {
      accessToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        address: user.address,
        role: user.role,
        isVerified: user.isVerified,
        isActive: user.isActive,
        createdAt: user.createdAt,
      },
    };
  }

  async getMe(userId: number) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        address: true,
        role: true,
        isVerified: true,
        isActive: true,
        createdAt: true,
      },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Tài khoản không tồn tại hoặc đã bị khóa');
    }

    return user;
  }

  private signToken(userId: number, email: string, role: string) {
    return this.jwtService.signAsync({
      sub: userId,
      email,
      role,
    });
  }
}
