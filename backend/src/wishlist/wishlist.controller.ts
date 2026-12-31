import {
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  AuthUserPayload,
  CurrentUser,
} from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { WishlistService } from './wishlist.service';

@ApiTags('Wishlist')
@ApiBearerAuth()
@Controller('wishlist')
@UseGuards(JwtAuthGuard)
export class WishlistController {
  constructor(private readonly wishlistService: WishlistService) {}

  @Get()
  list(@CurrentUser() user: AuthUserPayload) {
    return this.wishlistService.list(user.userId);
  }

  @Post(':productId/toggle')
  toggle(
    @CurrentUser() user: AuthUserPayload,
    @Param('productId', ParseIntPipe) productId: number,
  ) {
    return this.wishlistService.toggle(user.userId, productId);
  }

  @Delete(':productId')
  remove(
    @CurrentUser() user: AuthUserPayload,
    @Param('productId', ParseIntPipe) productId: number,
  ) {
    return this.wishlistService.remove(user.userId, productId);
  }
}
