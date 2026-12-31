import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsEnum } from 'class-validator';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  AuthUserPayload,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UsersService } from './users.service';

class UpdateRoleDto {
  @IsEnum(Role)
  role: Role;
}

class UpdateStatusDto {
  @IsBoolean()
  isActive: boolean;
}

@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  @Patch('profile')
  updateProfile(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.usersService.updateProfile(user.userId, dto);
  }

  @Roles(Role.ADMIN)
  @Get()
  findAll(@Query('includeUnverified') includeUnverified?: string) {
    return this.usersService.findAll(includeUnverified === 'true');
  }

  @Roles(Role.ADMIN)
  @Patch(':id/role')
  async updateRole(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateRoleDto,
    @CurrentUser() currentUser: AuthUserPayload,
  ) {
    const result = await this.usersService.updateRole(
      id,
      dto.role,
      currentUser.userId,
    );
    await this.auditLogsService.log({
      actorId: currentUser.userId,
      actorEmail: currentUser.email,
      actorRole: currentUser.role,
      action: 'USER_ROLE_UPDATED',
      entityType: 'User',
      entityId: id,
      details: { newRole: dto.role },
    });
    return result;
  }

  @Roles(Role.ADMIN)
  @Patch(':id/status')
  async updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateStatusDto,
    @CurrentUser() currentUser: AuthUserPayload,
  ) {
    const result = await this.usersService.updateStatus(
      id,
      dto.isActive,
      currentUser.userId,
    );
    await this.auditLogsService.log({
      actorId: currentUser.userId,
      actorEmail: currentUser.email,
      actorRole: currentUser.role,
      action: dto.isActive ? 'USER_ACTIVATED' : 'USER_LOCKED',
      entityType: 'User',
      entityId: id,
      details: { isActive: dto.isActive },
    });
    return result;
  }
}
