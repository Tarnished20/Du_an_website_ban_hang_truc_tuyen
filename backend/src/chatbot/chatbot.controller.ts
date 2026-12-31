import { Body, Controller, Get, Headers, Post, UseGuards } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import { ApiTags } from '@nestjs/swagger';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { ChatbotService } from './chatbot.service';
import { ChatMessageDto } from './dto/chat-message.dto';

@ApiTags('Chatbot')
@Controller('chat')
export class ChatbotController {
  constructor(
    private readonly chatbotService: ChatbotService,
    private readonly jwtService: JwtService,
  ) {}

  private extractAuthUser(authHeader?: string): {
    userId?: number;
    role?: string;
  } {
    if (!authHeader || !authHeader.startsWith('Bearer ')) return {};
    try {
      const payload = this.jwtService.verify(authHeader.slice(7).trim());
      return {
        userId: typeof payload?.sub === 'number' ? payload.sub : undefined,
        role: typeof payload?.role === 'string' ? payload.role : undefined,
      };
    } catch {
      return {};
    }
  }

  @Post()
  chat(
    @Body() dto: ChatMessageDto,
    @Headers('authorization') authHeader?: string,
  ) {
    const authUser = this.extractAuthUser(authHeader);
    return this.chatbotService.chat(dto, authUser);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN, Role.STAFF)
  @Get('logs')
  getLogs() {
    return this.chatbotService.getLogs();
  }
}
