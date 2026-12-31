import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { OrderStatus, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReviewDto } from './dto/create-review.dto';

@Injectable()
export class ReviewsService {
  constructor(private prisma: PrismaService) {}

  findAll(productId?: number) {
    return this.prisma.review.findMany({
      where: productId ? { productId } : undefined,
      orderBy: { createdAt: 'desc' },
      take: productId ? 50 : 12,
      include: {
        user: { select: { id: true, name: true, role: true } },
        product: { select: { id: true, title: true, slug: true } },
        replies: {
          orderBy: { createdAt: 'asc' },
          include: {
            user: { select: { id: true, name: true, role: true } },
          },
        },
      },
    });
  }

  async canReview(userId: number, productId: number): Promise<boolean> {
    const deliveredOrder = await this.prisma.order.findFirst({
      where: {
        userId,
        status: OrderStatus.DELIVERED,
        items: {
          some: { productId },
        },
      },
      select: { id: true },
    });
    return Boolean(deliveredOrder);
  }

  async create(userId: number, dto: CreateReviewDto) {
    const product = await this.prisma.product.findUnique({
      where: { id: dto.productId },
    });
    if (!product) {
      throw new NotFoundException('Không tìm thấy sản phẩm');
    }

    const purchased = await this.canReview(userId, dto.productId);
    if (!purchased) {
      throw new ForbiddenException(
        'Bạn chưa mua hoặc chưa nhận sản phẩm này thành công nên không thể đánh giá.',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const review = await tx.review.create({
        data: {
          userId,
          productId: dto.productId,
          rating: dto.rating,
          content: dto.content.trim(),
        },
        include: {
          user: { select: { id: true, name: true, role: true } },
          replies: {
            include: {
              user: { select: { id: true, name: true, role: true } },
            },
          },
        },
      });

      const aggregate = await tx.review.aggregate({
        where: { productId: dto.productId },
        _avg: { rating: true },
      });

      await tx.product.update({
        where: { id: dto.productId },
        data: {
          rating: Number((aggregate._avg.rating ?? dto.rating).toFixed(1)),
        },
      });

      return review;
    });
  }

  async createReply(
    reviewId: number,
    userId: number,
    userRole: string,
    content: string,
  ) {
    const review = await this.prisma.review.findUnique({
      where: { id: reviewId },
    });
    if (!review) {
      throw new NotFoundException('Không tìm thấy đánh giá');
    }

    const isStaffOrAdmin =
      userRole === Role.ADMIN || userRole === Role.STAFF;
    if (!isStaffOrAdmin && review.userId !== userId) {
      throw new ForbiddenException(
        'Chỉ tác giả đánh giá hoặc nhân viên/quản trị viên mới có thể phản hồi đánh giá này.',
      );
    }

    return this.prisma.reviewReply.create({
      data: {
        reviewId,
        userId,
        content: content.trim(),
      },
      include: {
        user: { select: { id: true, name: true, role: true } },
      },
    });
  }

  async removeReview(reviewId: number, userId: number, userRole: string) {
    const review = await this.prisma.review.findUnique({
      where: { id: reviewId },
    });
    if (!review) {
      throw new NotFoundException('Không tìm thấy đánh giá');
    }

    const isStaffOrAdmin =
      userRole === Role.ADMIN || userRole === Role.STAFF;
    if (!isStaffOrAdmin && review.userId !== userId) {
      throw new ForbiddenException('Bạn không có quyền xóa đánh giá này');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.review.delete({ where: { id: reviewId } });
      const aggregate = await tx.review.aggregate({
        where: { productId: review.productId },
        _avg: { rating: true },
      });
      await tx.product.update({
        where: { id: review.productId },
        data: {
          rating: Number((aggregate._avg.rating ?? 0).toFixed(1)),
        },
      });
    });

    return { message: 'Đã xóa đánh giá thành công' };
  }

  async removeReply(replyId: number, userId: number, userRole: string) {
    const reply = await this.prisma.reviewReply.findUnique({
      where: { id: replyId },
    });
    if (!reply) {
      throw new NotFoundException('Không tìm thấy phản hồi');
    }

    const isStaffOrAdmin =
      userRole === Role.ADMIN || userRole === Role.STAFF;
    if (!isStaffOrAdmin && reply.userId !== userId) {
      throw new ForbiddenException('Bạn không có quyền xóa phản hồi này');
    }

    await this.prisma.reviewReply.delete({ where: { id: replyId } });
    return { message: 'Đã xóa phản hồi thành công' };
  }
}
