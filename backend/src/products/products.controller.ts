import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import { ApiTags } from '@nestjs/swagger';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  AuthUserPayload,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CreateProductDto } from './dto/create-product.dto';
import { QueryProductDto } from './dto/query-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { ProductsService } from './products.service';

@ApiTags('Products')
@Controller('products')
export class ProductsController {
  constructor(
    private readonly productsService: ProductsService,
    private readonly jwtService: JwtService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  private isStaffOrAdminHeader(authHeader?: string): boolean {
    if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
    try {
      const payload = this.jwtService.verify(authHeader.slice(7).trim());
      return payload?.role === Role.ADMIN || payload?.role === Role.STAFF;
    } catch {
      return false;
    }
  }

  @Get()
  findAll(
    @Query() query: QueryProductDto,
    @Headers('authorization') authHeader?: string,
  ) {
    const canSeeInactive = this.isStaffOrAdminHeader(authHeader);
    return this.productsService.findAll({
      ...query,
      includeInactive: canSeeInactive ? query.includeInactive : false,
    });
  }

  @Get(':idOrSlug')
  findOne(
    @Param('idOrSlug') idOrSlug: string,
    @Headers('authorization') authHeader?: string,
  ) {
    return this.productsService.findOne(
      idOrSlug,
      this.isStaffOrAdminHeader(authHeader),
    );
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.STAFF)
  @Post()
  async create(
    @Body() dto: CreateProductDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    const result = await this.productsService.create(dto);
    await this.auditLogsService.log({
      actorId: user.userId,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'PRODUCT_CREATED',
      entityType: 'Product',
      entityId: result.id,
      details: { title: result.title, price: result.price },
    });
    return result;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.STAFF)
  @Patch(':id')
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProductDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    const result = await this.productsService.update(id, dto);
    await this.auditLogsService.log({
      actorId: user.userId,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'PRODUCT_UPDATED',
      entityType: 'Product',
      entityId: id,
      details: { title: result.title, isActive: result.isActive },
    });
    return result;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Delete(':id')
  async remove(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUserPayload,
  ) {
    const result = await this.productsService.remove(id);
    await this.auditLogsService.log({
      actorId: user.userId,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'PRODUCT_DELETED',
      entityType: 'Product',
      entityId: id,
    });
    return result;
  }
}
