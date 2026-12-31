import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AddCartItemDto, SyncCartDto, UpdateCartItemDto } from './dto/cart-item.dto';

@Injectable()
export class CartService {
  constructor(private prisma: PrismaService) {}

  async getCart(userId: number) {
    const items = await this.prisma.cartItem.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        product: {
          select: {
            id: true,
            title: true,
            slug: true,
            price: true,
            discountPercentage: true,
            discountAmount: true,
            srcUrl: true,
          },
        },
      },
    });

    const totalQuantities = items.reduce((sum, item) => sum + item.quantity, 0);
    return { items, totalQuantities };
  }

  async addItem(userId: number, dto: AddCartItemDto) {
    const product = await this.prisma.product.findUnique({
      where: { id: dto.productId },
    });
    if (!product) {
      throw new NotFoundException('Sản phẩm không tồn tại');
    }

    await this.prisma.cartItem.upsert({
      where: {
        userId_productId_colorName_size: {
          userId,
          productId: dto.productId,
          colorName: dto.colorName.trim(),
          size: dto.size.trim(),
        },
      },
      update: {
        quantity: { increment: dto.quantity },
      },
      create: {
        userId,
        productId: dto.productId,
        colorName: dto.colorName.trim(),
        size: dto.size.trim(),
        quantity: dto.quantity,
      },
    });

    return this.getCart(userId);
  }

  async updateItem(userId: number, itemId: number, dto: UpdateCartItemDto) {
    const existing = await this.prisma.cartItem.findFirst({
      where: { id: itemId, userId },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy sản phẩm trong giỏ hàng');
    }

    await this.prisma.cartItem.update({
      where: { id: itemId },
      data: { quantity: dto.quantity },
    });

    return this.getCart(userId);
  }

  async removeItem(userId: number, itemId: number) {
    const existing = await this.prisma.cartItem.findFirst({
      where: { id: itemId, userId },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy sản phẩm trong giỏ hàng');
    }

    await this.prisma.cartItem.delete({ where: { id: itemId } });
    return this.getCart(userId);
  }

  async syncCart(userId: number, dto: SyncCartDto) {
    for (const item of dto.items) {
      const product = await this.prisma.product.findUnique({
        where: { id: item.productId },
      });
      if (!product) continue;

      await this.prisma.cartItem.upsert({
        where: {
          userId_productId_colorName_size: {
            userId,
            productId: item.productId,
            colorName: item.colorName.trim(),
            size: item.size.trim(),
          },
        },
        update: {
          quantity: item.quantity,
        },
        create: {
          userId,
          productId: item.productId,
          colorName: item.colorName.trim(),
          size: item.size.trim(),
          quantity: item.quantity,
        },
      });
    }

    return this.getCart(userId);
  }

  async clearCart(userId: number) {
    await this.prisma.cartItem.deleteMany({ where: { userId } });
    return { items: [], totalQuantities: 0 };
  }
}
