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
  UseGuards,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import { ApiTags } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  AuthUserPayload,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CreateVoucherDto, ValidateVoucherDto } from './dto/voucher.dto';
import { VouchersService } from './vouchers.service';

class ToggleVoucherDto {
  @IsBoolean()
  isActive: boolean;
}

@ApiTags('Vouchers')
@Controller('vouchers')
export class VouchersController {
  constructor(
    private readonly vouchersService: VouchersService,
    private readonly jwtService: JwtService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  private extractUserId(authHeader?: string): number | undefined {
    if (!authHeader || !authHeader.startsWith('Bearer ')) return undefined;
    try {
      const token = authHeader.slice(7).trim();
      const payload = this.jwtService.verify(token);
      return typeof payload?.sub === 'number' ? payload.sub : undefined;
    } catch {
      return undefined;
    }
  }

  @Get('available')
  getAvailable(@Headers('authorization') authHeader?: string) {
    const userId = this.extractUserId(authHeader);
    return this.vouchersService.getAvailableVouchers(userId);
  }

  @Post('validate')
  async validate(
    @Body() dto: ValidateVoucherDto,
    @Headers('authorization') authHeader?: string,
  ) {
    const userId = this.extractUserId(authHeader);
    const { voucher, discountAmount } =
      await this.vouchersService.validateAndCompute(
        dto.code,
        dto.subtotal,
        userId,
      );
    return {
      code: voucher.code,
      description: voucher.description,
      discountType: voucher.discountType,
      discountValue: voucher.discountValue,
      discountAmount,
    };
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.STAFF)
  @Get()
  findAll() {
    return this.vouchersService.findAllForAdmin();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Post()
  async create(
    @Body() dto: CreateVoucherDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    const result = await this.vouchersService.create(dto);
    await this.auditLogsService.log({
      actorId: user.userId,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'VOUCHER_CREATED',
      entityType: 'Voucher',
      entityId: result.id,
      details: {
        code: result.code,
        discountType: result.discountType,
        discountValue: result.discountValue,
      },
    });
    return result;
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @Patch(':id/status')
  async toggleActive(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ToggleVoucherDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    const result = await this.vouchersService.toggleActive(id, dto.isActive);
    await this.auditLogsService.log({
      actorId: user.userId,
      actorEmail: user.email,
      actorRole: user.role,
      action: dto.isActive ? 'VOUCHER_ACTIVATED' : 'VOUCHER_DEACTIVATED',
      entityType: 'Voucher',
      entityId: id,
      details: { code: result.code, isActive: dto.isActive },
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
    const result = await this.vouchersService.remove(id);
    await this.auditLogsService.log({
      actorId: user.userId,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'VOUCHER_DELETED',
      entityType: 'Voucher',
      entityId: id,
    });
    return result;
  }
}
