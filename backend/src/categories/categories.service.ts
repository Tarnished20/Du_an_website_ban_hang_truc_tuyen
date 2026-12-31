import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { slugify } from '../common/utils/slugify';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoriesService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.category.findMany({
      orderBy: { id: 'asc' },
      include: {
        _count: {
          select: { products: true },
        },
      },
    });
  }

  async create(dto: CreateCategoryDto) {
    const slug = slugify(dto.slug || dto.name);
    const existing = await this.prisma.category.findUnique({ where: { slug } });
    if (existing) {
      throw new ConflictException('Slug danh mục đã tồn tại');
    }

    return this.prisma.category.create({
      data: {
        name: dto.name.trim(),
        slug,
        description: dto.description?.trim() || null,
      },
    });
  }

  async update(id: number, dto: UpdateCategoryDto) {
    const existing = await this.prisma.category.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy danh mục');
    }

    const nextSlug = dto.slug
      ? slugify(dto.slug)
      : dto.name
        ? slugify(dto.name)
        : existing.slug;

    if (nextSlug !== existing.slug) {
      const conflict = await this.prisma.category.findUnique({
        where: { slug: nextSlug },
      });
      if (conflict) {
        throw new ConflictException('Slug danh mục đã tồn tại');
      }
    }

    return this.prisma.category.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        slug: nextSlug,
        ...(dto.description !== undefined
          ? { description: dto.description.trim() }
          : {}),
      },
    });
  }

  async remove(id: number) {
    const category = await this.prisma.category.findUnique({
      where: { id },
      include: { _count: { select: { products: true } } },
    });
    if (!category) {
      throw new NotFoundException('Không tìm thấy danh mục');
    }
    if (category._count.products > 0) {
      throw new BadRequestException(
        'Không thể xóa danh mục đang có sản phẩm',
      );
    }
    await this.prisma.category.delete({ where: { id } });
    return { message: 'Đã xóa danh mục thành công' };
  }
}
