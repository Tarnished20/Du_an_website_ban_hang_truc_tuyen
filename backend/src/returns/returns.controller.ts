import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  AuthUserPayload,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import {
  CreateReturnRequestDto,
  UpdateReturnStatusDto,
} from './dto/return-request.dto';
import { ReturnsService } from './returns.service';

@ApiTags('Returns')
@ApiBearerAuth()
@Controller('returns')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ReturnsController {
  constructor(
    private readonly returnsService: ReturnsService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  @Post()
  create(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: CreateReturnRequestDto,
  ) {
    return this.returnsService.create(user.userId, dto);
  }

  @Get('my')
  findMy(@CurrentUser() user: AuthUserPayload) {
    return this.returnsService.findMy(user.userId);
  }

  @Roles(Role.ADMIN, Role.STAFF)
  @Get()
  findAll() {
    return this.returnsService.findAll();
  }

  @Roles(Role.ADMIN, Role.STAFF)
  @Patch(':id/status')
  async updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateReturnStatusDto,
    @CurrentUser() user: AuthUserPayload,
  ) {
    const result = await this.returnsService.updateStatus(id, dto);
    await this.auditLogsService.log({
      actorId: user.userId,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'RETURN_STATUS_UPDATED',
      entityType: 'ReturnRequest',
      entityId: id,
      details: { status: dto.status, adminNote: dto.adminNote ?? null },
    });
    return result;
  }
}
