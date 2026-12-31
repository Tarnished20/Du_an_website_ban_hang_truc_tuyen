import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  OrderStatus,
  PaymentStatus,
  ReturnStatus,
  ReturnType,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateReturnRequestDto,
  UpdateReturnStatusDto,
} from './dto/return-request.dto';

const RETURN_WINDOW_DAYS = 7;

@Injectable()
export class ReturnsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: number, dto: CreateReturnRequestDto) {
    const order = await this.prisma.order.findUnique({
      where: { id: dto.orderId },
      include: { items: true },
    });
    if (!order) {
      throw new NotFoundException('Không tìm thấy đơn hàng');
    }
    if (order.userId !== userId) {
      throw new ForbiddenException(
        'Đơn hàng này không thuộc tài khoản của bạn',
      );
    }
    if (order.status !== OrderStatus.DELIVERED) {
      throw new BadRequestException(
        'Chỉ có thể gửi yêu cầu Hoàn / Đổi hàng sau khi đơn hàng đã giao thành công (DELIVERED).',
      );
    }

    const deliveredRef = order.updatedAt ?? order.createdAt;
    const elapsedDays =
      (Date.now() - new Date(deliveredRef).getTime()) / (1000 * 60 * 60 * 24);
    if (elapsedDays > RETURN_WINDOW_DAYS) {
      throw new BadRequestException(
        `Đã quá thời hạn ${RETURN_WINDOW_DAYS} ngày kể từ khi nhận hàng để yêu cầu hoàn/đổi.`,
      );
    }

    const orderItem = order.items.find((i) => i.id === dto.orderItemId);
    if (!orderItem) {
      throw new BadRequestException(
        'Sản phẩm được chọn không nằm trong đơn hàng này',
      );
    }

    if (
      orderItem.productTitle.trim().toLowerCase() !==
        dto.productTitle.trim().toLowerCase() ||
      orderItem.colorName.trim().toLowerCase() !==
        dto.colorName.trim().toLowerCase() ||
      orderItem.size.trim().toLowerCase() !== dto.size.trim().toLowerCase()
    ) {
      throw new BadRequestException(
        'Thông tin sản phẩm, màu sắc hoặc kích cỡ không khớp với dữ liệu đơn hàng đã mua.',
      );
    }

    const existingActive = await this.prisma.returnRequest.findFirst({
      where: {
        orderItemId: orderItem.id,
        status: { in: [ReturnStatus.PENDING, ReturnStatus.APPROVED] },
      },
    });
    if (existingActive) {
      throw new BadRequestException(
        'Sản phẩm này trong đơn đã có yêu cầu hoàn/đổi đang được xử lý.',
      );
    }

    return this.prisma.returnRequest.create({
      data: {
        orderId: order.id,
        orderItemId: orderItem.id,
        userId,
        productTitle: orderItem.productTitle,
        colorName: orderItem.colorName,
        size: orderItem.size,
        type: dto.type,
        reason: dto.reason.trim(),
        description: dto.description.trim(),
        imageUrl: dto.imageUrl?.trim() || null,
      },
      include: {
        order: { select: { orderCode: true, trackingCode: true } },
      },
    });
  }

  findMy(userId: number) {
    return this.prisma.returnRequest.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        order: { select: { orderCode: true, trackingCode: true } },
      },
    });
  }

  findAll() {
    return this.prisma.returnRequest.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        order: {
          select: { orderCode: true, trackingCode: true, totalAmount: true },
        },
        user: { select: { id: true, name: true, email: true, phone: true } },
      },
    });
  }

  async updateStatus(id: number, dto: UpdateReturnStatusDto) {
    const existing = await this.prisma.returnRequest.findUnique({
      where: { id },
      include: {
        orderItem: true,
        order: true,
      },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy yêu cầu hoàn/đổi hàng');
    }

    if (
      existing.status === ReturnStatus.COMPLETED ||
      existing.status === ReturnStatus.REJECTED
    ) {
      throw new BadRequestException(
        `Yêu cầu đã ở trạng thái kết thúc (${existing.status}), không thể cập nhật lại.`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.returnRequest.update({
        where: { id },
        data: {
          status: dto.status,
          ...(dto.adminNote !== undefined
            ? { adminNote: dto.adminNote.trim() }
            : {}),
        },
        include: {
          order: { select: { orderCode: true, trackingCode: true } },
          user: { select: { id: true, name: true, email: true } },
        },
      });

      if (dto.status === ReturnStatus.COMPLETED) {
        // Hoàn lại tồn kho cho sản phẩm hoàn/đổi về
        await tx.productVariant.updateMany({
          where: {
            productId: existing.orderItem.productId,
            colorName: existing.orderItem.colorName,
            size: existing.orderItem.size,
          },
          data: { stock: { increment: existing.orderItem.quantity } },
        });

        // Nếu là yêu cầu hoàn tiền -> cập nhật trạng thái thanh toán của đơn
        if (
          existing.type === ReturnType.RETURN &&
          existing.order.paymentStatus === PaymentStatus.PAID
        ) {
          await tx.order.update({
            where: { id: existing.orderId },
            data: { paymentStatus: PaymentStatus.REFUNDED },
          });
        }
      }

      return updated;
    });
  }
}
