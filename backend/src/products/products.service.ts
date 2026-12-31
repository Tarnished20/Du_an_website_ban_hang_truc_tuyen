import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { slugify } from '../common/utils/slugify';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { QueryProductDto } from './dto/query-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

@Injectable()
export class ProductsService {
  constructor(private prisma: PrismaService) {}

  async findAll(query: QueryProductDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 12;
    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {};
    const andConditions: Prisma.ProductWhereInput[] = [];

    if (!query.includeInactive) {
      where.isActive = true;
    }

    if (query.search) {
      andConditions.push({
        OR: [
          { title: { contains: query.search, mode: 'insensitive' } },
          { description: { contains: query.search, mode: 'insensitive' } },
        ],
      });
    }

    if (query.category) {
      where.category = { slug: query.category };
    }

    if (query.style) {
      where.dressStyle = query.style;
    }

    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      where.price = {
        ...(query.minPrice !== undefined ? { gte: query.minPrice } : {}),
        ...(query.maxPrice !== undefined ? { lte: query.maxPrice } : {}),
      };
    }

    if (query.isNewArrival !== undefined) {
      where.isNewArrival = query.isNewArrival;
    }

    if (query.isBestSeller !== undefined) {
      where.isBestSeller = query.isBestSeller;
    }

    if (query.onSale) {
      andConditions.push({
        OR: [
          { discountPercentage: { gt: 0 } },
          { discountAmount: { gt: 0 } },
        ],
      });
    }

    if (andConditions.length > 0) {
      where.AND = andConditions;
    }

    if (query.color || query.size) {
      where.variants = {
        some: {
          ...(query.color
            ? { colorName: { contains: query.color, mode: 'insensitive' } }
            : {}),
          ...(query.size
            ? { size: { equals: query.size, mode: 'insensitive' } }
            : {}),
        },
      };
    }

    let orderBy: Prisma.ProductOrderByWithRelationInput = { rating: 'desc' };
    switch (query.sort) {
      case 'price_asc':
        orderBy = { price: 'asc' };
        break;
      case 'price_desc':
        orderBy = { price: 'desc' };
        break;
      case 'newest':
        orderBy = { createdAt: 'desc' };
        break;
      case 'popular':
      default:
        orderBy = { rating: 'desc' };
        break;
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          variants: { orderBy: { id: 'asc' } },
          _count: { select: { reviews: true } },
        },
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(idOrSlug: string, includeInactive = false) {
    const isNumeric = /^\d+$/.test(idOrSlug);
    const product = await this.prisma.product.findFirst({
      where: {
        ...(isNumeric ? { id: Number(idOrSlug) } : { slug: idOrSlug }),
        ...(includeInactive ? {} : { isActive: true }),
      },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        variants: { orderBy: { id: 'asc' } },
        _count: { select: { reviews: true } },
        reviews: {
          orderBy: { createdAt: 'desc' },
          include: {
            user: { select: { id: true, name: true, role: true } },
            replies: {
              orderBy: { createdAt: 'asc' },
              include: {
                user: { select: { id: true, name: true, role: true } },
              },
            },
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundException('Không tìm thấy sản phẩm');
    }

    return product;
  }

  async create(dto: CreateProductDto) {
    const category = await this.prisma.category.findUnique({
      where: { id: dto.categoryId },
    });
    if (!category) {
      throw new NotFoundException('Danh mục không tồn tại');
    }

    const slug = await this.ensureUniqueSlug(slugify(dto.slug || dto.title));

    return this.prisma.product.create({
      data: {
        title: dto.title.trim(),
        slug,
        description: dto.description?.trim() || null,
        price: dto.price,
        discountPercentage: dto.discountPercentage ?? 0,
        discountAmount: dto.discountAmount ?? 0,
        dressStyle: dto.dressStyle,
        isNewArrival: dto.isNewArrival ?? false,
        isBestSeller: dto.isBestSeller ?? false,
        isActive: dto.isActive ?? true,
        srcUrl: dto.srcUrl,
        gallery:
          dto.gallery && dto.gallery.length > 0 ? dto.gallery : [dto.srcUrl],
        material: dto.material?.trim() || null,
        careInstructions: dto.careInstructions?.trim() || null,
        fitType: dto.fitType?.trim() || null,
        pattern: dto.pattern?.trim() || null,
        categoryId: dto.categoryId,
        variants: dto.variants?.length
          ? {
              create: dto.variants.map((v) => ({
                colorName: v.colorName.trim(),
                colorCode: v.colorCode.trim(),
                size: v.size.trim(),
                stock: v.stock,
              })),
            }
          : undefined,
      },
      include: {
        category: true,
        variants: true,
      },
    });
  }

  async update(id: number, dto: UpdateProductDto) {
    const existing = await this.prisma.product.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy sản phẩm');
    }

    if (dto.categoryId !== undefined) {
      const category = await this.prisma.category.findUnique({
        where: { id: dto.categoryId },
      });
      if (!category) {
        throw new NotFoundException('Danh mục không tồn tại');
      }
    }

    let nextSlug = existing.slug;
    if (dto.slug) {
      nextSlug = slugify(dto.slug);
      const conflict = await this.prisma.product.findFirst({
        where: { slug: nextSlug, NOT: { id } },
      });
      if (conflict) {
        throw new ConflictException('Slug sản phẩm đã tồn tại');
      }
    }

    return this.prisma.$transaction(async (tx) => {
      if (dto.variants) {
        await tx.productVariant.deleteMany({ where: { productId: id } });
      }

      return tx.product.update({
        where: { id },
        data: {
          ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
          slug: nextSlug,
          ...(dto.description !== undefined
            ? { description: dto.description.trim() }
            : {}),
          ...(dto.price !== undefined ? { price: dto.price } : {}),
          ...(dto.discountPercentage !== undefined
            ? { discountPercentage: dto.discountPercentage }
            : {}),
          ...(dto.discountAmount !== undefined
            ? { discountAmount: dto.discountAmount }
            : {}),
          ...(dto.dressStyle !== undefined
            ? { dressStyle: dto.dressStyle }
            : {}),
          ...(dto.isNewArrival !== undefined
            ? { isNewArrival: dto.isNewArrival }
            : {}),
          ...(dto.isBestSeller !== undefined
            ? { isBestSeller: dto.isBestSeller }
            : {}),
          ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
          ...(dto.srcUrl !== undefined ? { srcUrl: dto.srcUrl } : {}),
          ...(dto.gallery !== undefined ? { gallery: dto.gallery } : {}),
          ...(dto.material !== undefined
            ? { material: dto.material.trim() || null }
            : {}),
          ...(dto.careInstructions !== undefined
            ? { careInstructions: dto.careInstructions.trim() || null }
            : {}),
          ...(dto.fitType !== undefined
            ? { fitType: dto.fitType.trim() || null }
            : {}),
          ...(dto.pattern !== undefined
            ? { pattern: dto.pattern.trim() || null }
            : {}),
          ...(dto.categoryId !== undefined
            ? { categoryId: dto.categoryId }
            : {}),
          ...(dto.variants
            ? {
                variants: {
                  create: dto.variants.map((v) => ({
                    colorName: v.colorName.trim(),
                    colorCode: v.colorCode.trim(),
                    size: v.size.trim(),
                    stock: v.stock,
                  })),
                },
              }
            : {}),
        },
        include: {
          category: true,
          variants: true,
        },
      });
    });
  }

  async remove(id: number) {
    const existing = await this.prisma.product.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy sản phẩm');
    }

    await this.prisma.product.delete({ where: { id } });
    return { message: 'Đã xóa sản phẩm thành công' };
  }

  private async ensureUniqueSlug(baseSlug: string): Promise<string> {
    let candidate = baseSlug || `san-pham-${Date.now()}`;
    let count = 1;
    while (
      await this.prisma.product.findUnique({ where: { slug: candidate } })
    ) {
      candidate = `${baseSlug}-${count++}`;
    }
    return candidate;
  }
}
