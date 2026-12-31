import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Prisma,
  Role,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { VouchersService } from '../vouchers/vouchers.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { VnpayService } from './vnpay.service';

const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  [OrderStatus.PENDING]: [OrderStatus.CONFIRMED, OrderStatus.CANCELLED],
  [OrderStatus.CONFIRMED]: [OrderStatus.SHIPPING, OrderStatus.CANCELLED],
  [OrderStatus.SHIPPING]: [OrderStatus.DELIVERED, OrderStatus.CANCELLED],
  [OrderStatus.DELIVERED]: [],
  [OrderStatus.CANCELLED]: [],
};

@Injectable()
export class OrdersService {
  constructor(
    private prisma: PrismaService,
    private vnpayService: VnpayService,
    private vouchersService: VouchersService,
    private configService: ConfigService,
  ) {}

  private isMockPaymentEnabled(): boolean {
    const flag = this.configService.get<string>('ENABLE_MOCK_PAYMENT');
    if (flag === 'false') return false;
    if (flag === 'true') return true;
    return process.env.NODE_ENV !== 'production';
  }

  private async restoreOrderInventoryAndVoucher(
    tx: Prisma.TransactionClient,
    order: {
      id: number;
      voucherCode: string | null;
      items: Array<{
        productId: number;
        colorName: string;
        size: string;
        quantity: number;
      }>;
    },
  ) {
    for (const item of order.items) {
      await tx.productVariant.updateMany({
        where: {
          productId: item.productId,
          colorName: item.colorName,
          size: item.size,
        },
        data: { stock: { increment: item.quantity } },
      });
    }

    if (order.voucherCode) {
      await tx.voucher.updateMany({
        where: { code: order.voucherCode, usedCount: { gt: 0 } },
        data: { usedCount: { decrement: 1 } },
      });
    }
  }

  async createOrder(userId: number, dto: CreateOrderDto, ipAddr: string) {
    let validatedVoucher: { id: number; code: string; discountAmount: number } | null =
      null;

    const order = await this.prisma.$transaction(async (tx) => {
      let subtotal = 0;
      let discountTotal = 0;
      const orderItemsData: Array<{
        productId: number;
        productTitle: string;
        productImage: string;
        colorName: string;
        size: string;
        unitPrice: number;
        discountPercentage: number;
        quantity: number;
      }> = [];

      for (const item of dto.items) {
        const product = await tx.product.findFirst({
          where: { id: item.productId, isActive: true },
          include: { variants: true },
        });
        if (!product) {
          throw new NotFoundException(
            `Sản phẩm ID ${item.productId} không tồn tại hoặc đã ngừng bán`,
          );
        }

        const variant = product.variants.find(
          (v) =>
            v.colorName.toLowerCase() === item.colorName.trim().toLowerCase() &&
            v.size.toLowerCase() === item.size.trim().toLowerCase(),
        );

        if (variant) {
          // Trừ tồn kho nguyên tử (chống race condition bán quá số lượng)
          const updated = await tx.productVariant.updateMany({
            where: {
              id: variant.id,
              stock: { gte: item.quantity },
            },
            data: { stock: { decrement: item.quantity } },
          });
          if (updated.count === 0) {
            throw new BadRequestException(
              `Sản phẩm "${product.title}" (${item.colorName} - ${item.size}) không đủ số lượng trong kho`,
            );
          }
        }

        const lineSubtotal = product.price * item.quantity;
        const discountedUnitPrice =
          product.discountPercentage > 0
            ? Math.round(
                (product.price * (100 - product.discountPercentage)) / 100,
              )
            : product.discountAmount > 0
              ? Math.max(0, product.price - product.discountAmount)
              : product.price;

        const lineDiscount =
          (product.price - discountedUnitPrice) * item.quantity;

        subtotal += lineSubtotal;
        discountTotal += lineDiscount;

        orderItemsData.push({
          productId: product.id,
          productTitle: product.title,
          productImage: product.srcUrl,
          colorName: variant ? variant.colorName : item.colorName.trim(),
          size: variant ? variant.size : item.size.trim(),
          unitPrice: product.price,
          discountPercentage: product.discountPercentage,
          quantity: item.quantity,
        });
      }

      const afterProductDiscount = Math.max(0, subtotal - discountTotal);
      let voucherCode: string | null = null;
      let voucherDiscount = 0;

      if (dto.voucherCode && dto.voucherCode.trim()) {
        const result = await this.vouchersService.validateAndCompute(
          dto.voucherCode,
          afterProductDiscount,
          userId,
          tx,
        );
        if (result.voucher.usageLimit !== null) {
          const bumped = await tx.voucher.updateMany({
            where: {
              id: result.voucher.id,
              usedCount: { lt: result.voucher.usageLimit },
            },
            data: { usedCount: { increment: 1 } },
          });
          if (bumped.count === 0) {
            throw new BadRequestException(
              `Mã voucher "${result.voucher.code}" đã hết lượt sử dụng`,
            );
          }
        } else {
          await tx.voucher.update({
            where: { id: result.voucher.id },
            data: { usedCount: { increment: 1 } },
          });
        }

        validatedVoucher = {
          id: result.voucher.id,
          code: result.voucher.code,
          discountAmount: result.discountAmount,
        };
        voucherCode = result.voucher.code;
        voucherDiscount = result.discountAmount;
      }

      const shippingFee = 0;
      const totalAmount = Math.max(
        0,
        afterProductDiscount - voucherDiscount + shippingFee,
      );
      const orderCode = `ORD${Date.now()}${Math.floor(100 + Math.random() * 900)}`;
      const year = new Date().getFullYear();
      const trackingCode = `GHN-${year}${Math.floor(100000 + Math.random() * 900000)}`;

      const created = await tx.order.create({
        data: {
          orderCode,
          trackingCode,
          userId,
          recipientName: dto.recipientName.trim(),
          recipientPhone: dto.recipientPhone.trim(),
          shippingAddress: dto.shippingAddress.trim(),
          note: dto.note?.trim() || null,
          subtotal,
          discountTotal,
          voucherCode,
          voucherDiscount,
          shippingFee,
          totalAmount,
          paymentMethod: dto.paymentMethod,
          paymentStatus: PaymentStatus.UNPAID,
          status: OrderStatus.PENDING,
          vnpTxnRef:
            dto.paymentMethod === PaymentMethod.VNPAY ? orderCode : null,
          items: {
            create: orderItemsData,
          },
        },
        include: {
          items: true,
        },
      });

      if (dto.clearCart !== false) {
        await tx.cartItem.deleteMany({ where: { userId } });
      }

      return created;
    });

    let paymentUrl: string | null = null;
    if (order.paymentMethod === PaymentMethod.VNPAY) {
      paymentUrl = this.vnpayService.createPaymentUrl({
        orderCode: order.orderCode,
        amountVnd: order.totalAmount,
        orderInfo: `Thanh toan don hang ${order.orderCode}`,
        ipAddr,
      });
    }

    return {
      order,
      appliedVoucher: validatedVoucher,
      paymentUrl,
      vnpayConfigured: this.vnpayService.isConfigured(),
      mockPaymentEnabled: this.isMockPaymentEnabled(),
    };
  }

  private async processVnpayCallback(query: Record<string, string>) {
    const verification = this.vnpayService.verifyReturnQuery(query);
    if (!verification.orderCode) {
      return {
        rspCode: '01',
        success: false,
        message: 'Thiếu mã giao dịch VNPay',
        order: null,
      };
    }

    const order = await this.prisma.order.findUnique({
      where: { orderCode: verification.orderCode },
      include: { items: true },
    });
    if (!order) {
      return {
        rspCode: '01',
        success: false,
        message: 'Không tìm thấy đơn hàng',
        order: null,
      };
    }

    if (!verification.isValid) {
      return {
        rspCode: '97',
        success: false,
        message: 'Chữ ký VNPay không hợp lệ',
        order,
      };
    }

    if (verification.amountVnd !== order.totalAmount) {
      return {
        rspCode: '04',
        success: false,
        message: 'Số tiền thanh toán không khớp với giá trị đơn hàng',
        order,
      };
    }

    // Idempotency: tránh ghi đè hoặc hoàn kho 2 lần khi F5 / VNPay gọi lại IPN
    if (order.paymentStatus === PaymentStatus.PAID) {
      return {
        rspCode: '02',
        success: true,
        message: 'Đơn hàng đã được thanh toán trước đó',
        order,
      };
    }

    if (order.status === OrderStatus.CANCELLED) {
      return {
        rspCode: '02',
        success: false,
        message: 'Đơn hàng đã bị hủy',
        order,
      };
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      if (!verification.isSuccess && order.paymentStatus === PaymentStatus.UNPAID) {
        // Thanh toán thất bại -> tự động hủy đơn, hoàn lại tồn kho và voucher
        await this.restoreOrderInventoryAndVoucher(tx, order);
        return tx.order.update({
          where: { id: order.id },
          data: {
            paymentStatus: PaymentStatus.FAILED,
            status: OrderStatus.CANCELLED,
            vnpTransactionNo: verification.transactionNo || null,
          },
          include: { items: true },
        });
      }

      if (verification.isSuccess) {
        return tx.order.update({
          where: { id: order.id },
          data: {
            paymentStatus: PaymentStatus.PAID,
            status:
              order.status === OrderStatus.PENDING
                ? OrderStatus.CONFIRMED
                : order.status,
            vnpTransactionNo: verification.transactionNo || null,
            paidAt: new Date(),
          },
          include: { items: true },
        });
      }

      return order;
    });

    return {
      rspCode: '00',
      success: verification.isSuccess,
      message: verification.isSuccess
        ? 'Thanh toán VNPay thành công'
        : `Thanh toán VNPay thất bại (Mã lỗi: ${verification.responseCode}). Đơn đã hủy và hoàn lại tồn kho.`,
      order: updated,
    };
  }

  async handleVnpayReturn(query: Record<string, string>) {
    const result = await this.processVnpayCallback(query);
    if (!result.order && result.rspCode === '01') {
      throw new BadRequestException(result.message);
    }
    return {
      success: result.success,
      message: result.message,
      order: result.order,
    };
  }

  async handleVnpayIpn(query: Record<string, string>) {
    const result = await this.processVnpayCallback(query);
    return {
      RspCode: result.rspCode,
      Message: result.message,
    };
  }

  async simulatePaymentSuccess(
    orderId: number,
    userId: number,
    userRole: string,
  ) {
    if (!this.isMockPaymentEnabled()) {
      throw new ForbiddenException(
        'Tính năng giả lập thanh toán đã bị tắt trên môi trường hiện tại.',
      );
    }

    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });
    if (!order) {
      throw new NotFoundException('Không tìm thấy đơn hàng');
    }

    const isStaffOrAdmin =
      userRole === Role.ADMIN || userRole === Role.STAFF;

    if (order.userId !== userId && !isStaffOrAdmin) {
      throw new ForbiddenException('Bạn không có quyền thao tác đơn hàng này');
    }

    if (order.status === OrderStatus.CANCELLED) {
      throw new BadRequestException('Không thể thanh toán đơn hàng đã hủy');
    }

    if (order.paymentStatus === PaymentStatus.PAID) {
      return {
        message: 'Đơn hàng đã được thanh toán trước đó',
        order,
      };
    }

    const updated = await this.prisma.order.update({
      where: { id: orderId },
      data: {
        paymentStatus: PaymentStatus.PAID,
        status:
          order.status === OrderStatus.PENDING
            ? OrderStatus.CONFIRMED
            : order.status,
        vnpTransactionNo: `MOCK-${Date.now()}`,
        paidAt: new Date(),
      },
      include: { items: true },
    });

    return {
      message: 'Giả lập thanh toán thành công',
      order: updated,
    };
  }

  async cancelMyOrder(orderId: number, userId: number) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });
    if (!order) {
      throw new NotFoundException('Không tìm thấy đơn hàng');
    }
    if (order.userId !== userId) {
      throw new ForbiddenException('Bạn không có quyền hủy đơn hàng này');
    }
    if (order.status !== OrderStatus.PENDING) {
      throw new BadRequestException(
        'Chỉ có thể hủy đơn hàng khi đang ở trạng thái Chờ xác nhận',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      await this.restoreOrderInventoryAndVoucher(tx, order);
      return tx.order.update({
        where: { id: orderId },
        data: {
          status: OrderStatus.CANCELLED,
          paymentStatus:
            order.paymentStatus === PaymentStatus.PAID
              ? PaymentStatus.REFUNDED
              : order.paymentStatus,
        },
        include: { items: true },
      });
    });
  }

  async findMyOrders(userId: number) {
    return this.prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { items: true },
    });
  }

  async findOne(orderId: number, userId: number, userRole: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: true,
        user: { select: { id: true, name: true, email: true } },
      },
    });
    if (!order) {
      throw new NotFoundException('Không tìm thấy đơn hàng');
    }

    const isStaffOrAdmin =
      userRole === Role.ADMIN || userRole === Role.STAFF;

    if (order.userId !== userId && !isStaffOrAdmin) {
      throw new ForbiddenException('Bạn không có quyền xem đơn hàng này');
    }

    return order;
  }

  async findAllForAdmin() {
    return this.prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        items: true,
        user: { select: { id: true, name: true, email: true } },
      },
    });
  }

  async updateStatus(orderId: number, status: OrderStatus) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });
    if (!order) {
      throw new NotFoundException('Không tìm thấy đơn hàng');
    }

    if (order.status === status) {
      return order;
    }

    const allowed = ALLOWED_ORDER_TRANSITIONS[order.status] ?? [];
    if (!allowed.includes(status)) {
      throw new BadRequestException(
        `Không thể chuyển trạng thái đơn hàng từ "${order.status}" sang "${status}"`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      if (status === OrderStatus.CANCELLED) {
        await this.restoreOrderInventoryAndVoucher(tx, order);
        return tx.order.update({
          where: { id: orderId },
          data: {
            status,
            paymentStatus:
              order.paymentStatus === PaymentStatus.PAID
                ? PaymentStatus.REFUNDED
                : order.paymentStatus,
          },
          include: { items: true },
        });
      }

      const paymentStatus =
        status === OrderStatus.DELIVERED &&
        order.paymentStatus === PaymentStatus.UNPAID
          ? PaymentStatus.PAID
          : order.paymentStatus;

      return tx.order.update({
        where: { id: orderId },
        data: {
          status,
          paymentStatus,
          ...(paymentStatus === PaymentStatus.PAID && !order.paidAt
            ? { paidAt: new Date() }
            : {}),
        },
        include: { items: true },
      });
    });
  }

  async getAdminStats() {
    const vnOffsetMs = 7 * 60 * 60 * 1000;
    const toVnDateKey = (date: Date) =>
      new Date(date.getTime() + vnOffsetMs).toISOString().slice(0, 10);

    const now = new Date();
    const todayKey = toVnDateKey(now);
    const monthPrefix = todayKey.slice(0, 7);
    const fourteenDaysAgo = new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000);
    const startOfMonthApprox = new Date(
      now.getFullYear(),
      now.getMonth(),
      1,
    );
    const queryFrom =
      startOfMonthApprox < fourteenDaysAgo
        ? startOfMonthApprox
        : fourteenDaysAgo;

    const [
      totalProducts,
      totalUsers,
      totalOrders,
      pendingOrders,
      statusGroups,
      revenueAll,
      recentPeriodOrders,
      lowStockVariants,
      failedOrUnpaidVnpayOrders,
      recentOrders,
    ] = await this.prisma.$transaction([
      this.prisma.product.count(),
      this.prisma.user.count({ where: { role: Role.USER } }),
      this.prisma.order.count(),
      this.prisma.order.count({ where: { status: OrderStatus.PENDING } }),
      this.prisma.order.groupBy({
        by: ['status'],
        orderBy: { status: 'asc' },
        _count: { id: true },
        _sum: { totalAmount: true },
      }),
      this.prisma.order.aggregate({
        where: {
          OR: [
            { paymentStatus: PaymentStatus.PAID },
            { status: OrderStatus.DELIVERED },
          ],
          status: { not: OrderStatus.CANCELLED },
        },
        _sum: { totalAmount: true },
      }),
      this.prisma.order.findMany({
        where: {
          createdAt: { gte: queryFrom },
          status: { not: OrderStatus.CANCELLED },
        },
        select: {
          totalAmount: true,
          paymentStatus: true,
          status: true,
          createdAt: true,
        },
      }),
      this.prisma.productVariant.findMany({
        where: { stock: { lt: 5 } },
        orderBy: { stock: 'asc' },
        take: 10,
        include: {
          product: { select: { id: true, title: true, srcUrl: true } },
        },
      }),
      this.prisma.order.findMany({
        where: {
          paymentMethod: PaymentMethod.VNPAY,
          paymentStatus: { in: [PaymentStatus.FAILED, PaymentStatus.UNPAID] },
        },
        orderBy: { createdAt: 'desc' },
        take: 8,
        select: {
          id: true,
          orderCode: true,
          recipientName: true,
          totalAmount: true,
          paymentStatus: true,
          status: true,
          createdAt: true,
        },
      }),
      this.prisma.order.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true } },
          _count: { select: { items: true } },
        },
      }),
    ]);

    let todayRevenue = 0;
    let todayOrders = 0;
    let monthRevenue = 0;
    const chartMap = new Map<
      string,
      { date: string; label: string; revenue: number; orders: number }
    >();

    for (let i = 13; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const key = toVnDateKey(d);
      const [, mm, dd] = key.split('-');
      chartMap.set(key, {
        date: key,
        label: `${dd}/${mm}`,
        revenue: 0,
        orders: 0,
      });
    }

    for (const o of recentPeriodOrders) {
      const key = toVnDateKey(o.createdAt);
      const isCountedRevenue =
        o.paymentStatus === PaymentStatus.PAID ||
        o.status === OrderStatus.DELIVERED;

      if (key === todayKey) {
        todayOrders += 1;
        if (isCountedRevenue) {
          todayRevenue += o.totalAmount;
        }
      }
      if (key.startsWith(monthPrefix) && isCountedRevenue) {
        monthRevenue += o.totalAmount;
      }

      const entry = chartMap.get(key);
      if (entry) {
        entry.orders += 1;
        if (isCountedRevenue) {
          entry.revenue += o.totalAmount;
        }
      }
    }

    const orderStatusBreakdown = Object.values(OrderStatus).map((st) => {
      const found = statusGroups.find((g) => g.status === st);
      const countVal =
        typeof found?._count === 'object' && found._count
          ? (found._count.id ?? 0)
          : 0;
      const amountVal =
        typeof found?._sum === 'object' && found._sum
          ? (found._sum.totalAmount ?? 0)
          : 0;
      return {
        status: st,
        count: countVal,
        totalAmount: amountVal,
      };
    });

    return {
      totalRevenue: revenueAll._sum.totalAmount ?? 0,
      todayRevenue,
      monthRevenue,
      totalOrders,
      todayOrders,
      pendingOrders,
      totalProducts,
      totalUsers,
      revenueChart: Array.from(chartMap.values()),
      orderStatusBreakdown,
      lowStockVariants,
      failedOrUnpaidVnpayOrders,
      recentOrders,
    };
  }

  async exportOrdersCsv(): Promise<string> {
    const orders = await this.findAllForAdmin();
    const escapeCell = (value: unknown): string => {
      const str = value === null || value === undefined ? '' : String(value);
      const escaped = str.replace(/"/g, '""');
      return `"${escaped}"`;
    };

    const header = [
      'Mã đơn',
      'Mã vận đơn',
      'Khách hàng',
      'Email',
      'SĐT nhận',
      'Địa chỉ giao',
      'Sản phẩm',
      'Tạm tính (VNĐ)',
      'Giảm giá voucher (VNĐ)',
      'Phí ship (VNĐ)',
      'Tổng tiền (VNĐ)',
      'Phương thức TT',
      'Trạng thái TT',
      'Trạng thái đơn',
      'Ngày tạo',
    ];

    const rows = orders.map((order) => {
      const itemsText = order.items
        .map(
          (item) =>
            `${item.productTitle} (${item.colorName}/${item.size}) x${item.quantity}`,
        )
        .join('; ');
      return [
        order.orderCode,
        order.trackingCode || '',
        order.recipientName,
        order.user?.email || '',
        order.recipientPhone,
        order.shippingAddress,
        itemsText,
        order.subtotal,
        order.voucherDiscount,
        order.shippingFee,
        order.totalAmount,
        order.paymentMethod,
        order.paymentStatus,
        order.status,
        order.createdAt.toISOString(),
      ]
        .map(escapeCell)
        .join(',');
    });

    return `\uFEFF${header.map(escapeCell).join(',')}\r\n${rows.join('\r\n')}`;
  }
}
