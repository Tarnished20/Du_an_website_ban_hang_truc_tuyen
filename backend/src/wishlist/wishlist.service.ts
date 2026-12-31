import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class WishlistService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: number) {
    const items = await this.prisma.wishlistItem.findMany({
      where: { userId, product: { isActive: true } },
      orderBy: { createdAt: 'desc' },
      include: {
        product: {
          include: {
            category: { select: { id: true, name: true, slug: true } },
            _count: { select: { reviews: true } },
          },
        },
      },
    });
    return items.map((i) => ({
      id: i.id,
      productId: i.productId,
      createdAt: i.createdAt,
      product: {
        ...i.product,
        reviewCount: i.product._count.reviews,
      },
    }));
  }

  async toggle(userId: number, productId: number) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: { id: true, isActive: true },
    });
    if (!product || !product.isActive) {
      throw new NotFoundException('Không tìm thấy sản phẩm');
    }

    const existing = await this.prisma.wishlistItem.findUnique({
      where: { userId_productId: { userId, productId } },
    });

    if (existing) {
      await this.prisma.wishlistItem.delete({ where: { id: existing.id } });
      return { wishlisted: false, productId };
    }

    await this.prisma.wishlistItem.create({
      data: { userId, productId },
    });
    return { wishlisted: true, productId };
  }

  async remove(userId: number, productId: number) {
    await this.prisma.wishlistItem.deleteMany({
      where: { userId, productId },
    });
    return { wishlisted: false, productId };
  }
}
