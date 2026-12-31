import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Request, Response } from 'express';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  AuthUserPayload,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { OrdersService } from './orders.service';

@ApiTags('Orders')
@ApiBearerAuth()
@Controller('orders')
export class OrdersController {
  constructor(
    private readonly ordersService: OrdersService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  @Get('vnpay-return')
  handleVnpayReturn(@Query() query: Record<string, string>) {
    return this.ordersService.handleVnpayReturn(query);
  }

  @Get('vnpay-ipn')
  handleVnpayIpn(@Query() query: Record<string, string>) {
    return this.ordersService.handleVnpayIpn(query);
  }

  @UseGuards(JwtAuthGuard)
  @Post()
  createOrder(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: CreateOrderDto,
    @Req() req: Request,
  ) {
    const ipAddr =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.ip ||
      '127.0.0.1';
    return this.ordersService.createOrder(user.userId, dto, ipAddr);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/simulate-payment')
  simulatePaymentSuccess(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.ordersService.simulatePaymentSuccess(
      id,
      user.userId,
      user.role,
    );
  }

  @UseGuards(JwtAuthGuard)
  @Patch(':id/cancel')
  cancelMyOrder(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.ordersService.cancelMyOrder(id, user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Get('my')
  findMyOrders(@CurrentUser() user: AuthUserPayload) {
    return this.ordersService.findMyOrders(user.userId);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.STAFF)
  @Get('admin/stats')
  getAdminStats() {
    return this.ordersService.getAdminStats();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.STAFF)
  @Get('export')
  async exportOrdersCsv(
    @Res() res: Response,
    @CurrentUser() user: AuthUserPayload,
  ) {
    const csv = await this.ordersService.exportOrdersCsv();
    await this.auditLogsService.log({
      actorId: user.userId,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'ORDERS_EXPORTED_CSV',
      entityType: 'Order',
    });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="shopco-orders-${new Date().toISOString().slice(0, 10)}.csv"`,
    );
    res.send(csv);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.STAFF)
  @Get()
  findAllForAdmin() {
    return this.ordersService.findAllForAdmin();
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.ordersService.findOne(id, user.userId, user.role);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.STAFF)
  @Patch(':id/status')
  async updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateOrderStatusDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    const result = await this.ordersService.updateStatus(id, dto.status);
    await this.auditLogsService.log({
      actorId: user.userId,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'ORDER_STATUS_UPDATED',
      entityType: 'Order',
      entityId: id,
      details: { orderCode: result.orderCode, status: dto.status },
    });
    return result;
  }
}
