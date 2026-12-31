import { Injectable, Logger } from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export interface RecordAuditLogInput {
  actorId?: number | null;
  actorEmail?: string | null;
  actorRole?: Role | string | null;
  action: string;
  entityType: string;
  entityId?: string | number | null;
  details?: Prisma.InputJsonValue;
}

@Injectable()
export class AuditLogsService {
  private readonly logger = new Logger(AuditLogsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async log(input: RecordAuditLogInput): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          actorId: input.actorId ?? null,
          actorEmail: input.actorEmail ?? null,
          actorRole:
            input.actorRole &&
            Object.values(Role).includes(input.actorRole as Role)
              ? (input.actorRole as Role)
              : null,
          action: input.action,
          entityType: input.entityType,
          entityId:
            input.entityId !== undefined && input.entityId !== null
              ? String(input.entityId)
              : null,
          details: input.details,
        },
      });
    } catch (err: any) {
      this.logger.warn(`Không thể ghi AuditLog (${input.action}): ${err?.message}`);
    }
  }

  findRecent(params: { limit?: number; entityType?: string; action?: string }) {
    const take = Math.min(Math.max(params.limit || 100, 1), 300);
    return this.prisma.auditLog.findMany({
      where: {
        ...(params.entityType ? { entityType: params.entityType } : {}),
        ...(params.action ? { action: params.action } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take,
      include: {
        actor: {
          select: { id: true, name: true, email: true, role: true },
        },
      },
    });
  }
}
