import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { IsString, MinLength } from 'class-validator';
import { ApiTags } from '@nestjs/swagger';
import {
  AuthUserPayload,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreateReviewDto } from './dto/create-review.dto';
import { ReviewsService } from './reviews.service';

class CreateReplyDto {
  @IsString()
  @MinLength(1, { message: 'Nội dung phản hồi không được để trống' })
  content: string;
}

@ApiTags('Reviews')
@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Get()
  findAll(@Query('productId') productId?: string) {
    return this.reviewsService.findAll(
      productId ? Number(productId) : undefined,
    );
  }

  @UseGuards(JwtAuthGuard)
  @Get('can-review')
  async canReview(
    @CurrentUser() user: AuthUserPayload,
    @Query('productId', ParseIntPipe) productId: number,
  ) {
    const canReview = await this.reviewsService.canReview(
      user.userId,
      productId,
    );
    return { canReview };
  }

  @UseGuards(JwtAuthGuard)
  @Post()
  create(
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: CreateReviewDto,
  ) {
    return this.reviewsService.create(user.userId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/replies')
  createReply(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUserPayload,
    @Body() dto: CreateReplyDto,
  ) {
    return this.reviewsService.createReply(
      id,
      user.userId,
      user.role,
      dto.content,
    );
  }

  @UseGuards(JwtAuthGuard)
  @Delete('replies/:replyId')
  removeReply(
    @Param('replyId', ParseIntPipe) replyId: number,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.reviewsService.removeReply(replyId, user.userId, user.role);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  removeReview(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUserPayload,
  ) {
    return this.reviewsService.removeReview(id, user.userId, user.role);
  }
}
