import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DiscountType, OrderStatus, Prisma, Voucher } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateVoucherDto } from './dto/voucher.dto';

@Injectable()
export class VouchersService {
  constructor(private prisma: PrismaService) {}

  findAllForAdmin() {
    return this.prisma.voucher.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(dto: CreateVoucherDto) {
    const code = dto.code.trim().toUpperCase();
    const existing = await this.prisma.voucher.findUnique({ where: { code } });
    if (existing) {
      throw new ConflictException(`Mã voucher "${code}" đã tồn tại`);
    }
    if (
      dto.discountType === DiscountType.PERCENTAGE &&
      dto.discountValue > 100
    ) {
      throw new BadRequestException('Giảm giá theo % tối đa là 100%');
    }

    return this.prisma.voucher.create({
      data: {
        code,
        description: dto.description?.trim() || null,
        discountType: dto.discountType,
        discountValue: dto.discountValue,
        minOrderAmount: dto.minOrderAmount ?? 0,
        maxDiscountAmount: dto.maxDiscountAmount ?? null,
        usageLimit: dto.usageLimit ?? null,
        isFirstOrderOnly: dto.isFirstOrderOnly ?? false,
        isActive: dto.isActive ?? true,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
      },
    });
  }

  async toggleActive(id: number, isActive: boolean) {
    const existing = await this.prisma.voucher.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy voucher');
    }
    return this.prisma.voucher.update({
      where: { id },
      data: { isActive },
    });
  }

  async remove(id: number) {
    const existing = await this.prisma.voucher.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy voucher');
    }
    await this.prisma.voucher.delete({ where: { id } });
    return { message: 'Đã xóa voucher thành công' };
  }

  async getAvailableVouchers(userId?: number) {
    const now = new Date();
    const vouchers = await this.prisma.voucher.findMany({
      where: {
        isActive: true,
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      orderBy: [{ isFirstOrderOnly: 'desc' }, { createdAt: 'desc' }],
    });

    let userOrderCount = 0;
    if (userId) {
      userOrderCount = await this.prisma.order.count({
        where: {
          userId,
          status: { not: OrderStatus.CANCELLED },
        },
      });
    }

    return vouchers
      .filter((v) => v.usageLimit === null || v.usedCount < v.usageLimit)
      .map((v) => {
        let eligible = true;
        let reason: string | null = null;
        if (v.isFirstOrderOnly) {
          if (!userId) {
            eligible = false;
            reason = 'Đăng nhập để sử dụng ưu đãi đơn hàng đầu tiên';
          } else if (userOrderCount > 0) {
            eligible = false;
            reason = 'Chỉ áp dụng cho đơn hàng đầu tiên';
          }
        }
        return {
          ...v,
          eligible,
          reason,
        };
      });
  }

  async validateAndCompute(
    codeInput: string,
    subtotal: number,
    userId?: number,
    tx?: Prisma.TransactionClient,
  ): Promise<{ voucher: Voucher; discountAmount: number }> {
    const db = tx ?? this.prisma;
    const code = codeInput.trim().toUpperCase();
    const voucher = await db.voucher.findUnique({ where: { code } });
    if (!voucher || !voucher.isActive) {
      throw new BadRequestException(
        `Mã voucher "${code}" không tồn tại hoặc đã ngừng áp dụng`,
      );
    }

    if (voucher.expiresAt && voucher.expiresAt < new Date()) {
      throw new BadRequestException(`Mã voucher "${code}" đã hết hạn`);
    }

    if (
      voucher.usageLimit !== null &&
      voucher.usedCount >= voucher.usageLimit
    ) {
      throw new BadRequestException(`Mã voucher "${code}" đã hết lượt sử dụng`);
    }

    if (subtotal < voucher.minOrderAmount) {
      throw new BadRequestException(
        `Đơn hàng tối thiểu ${voucher.minOrderAmount.toLocaleString('vi-VN')} ₫ để áp dụng mã "${code}"`,
      );
    }

    if (voucher.isFirstOrderOnly) {
      if (!userId) {
        throw new BadRequestException(
          'Vui lòng đăng nhập để sử dụng voucher đơn hàng đầu tiên',
        );
      }
      const existingOrders = await db.order.count({
        where: {
          userId,
          status: { not: OrderStatus.CANCELLED },
        },
      });
      if (existingOrders > 0) {
        throw new BadRequestException(
          `Mã "${code}" chỉ áp dụng cho đơn hàng đầu tiên của tài khoản`,
        );
      }
    }

    let discountAmount = 0;
    if (voucher.discountType === DiscountType.PERCENTAGE) {
      discountAmount = Math.round((subtotal * voucher.discountValue) / 100);
      if (
        voucher.maxDiscountAmount !== null &&
        discountAmount > voucher.maxDiscountAmount
      ) {
        discountAmount = voucher.maxDiscountAmount;
      }
    } else {
      discountAmount = voucher.discountValue;
    }

    discountAmount = Math.min(subtotal, Math.max(0, discountAmount));
    return { voucher, discountAmount };
  }
}
