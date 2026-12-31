import {
  Controller,
  Post,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { Role } from '@prisma/client';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { memoryStorage } from 'multer';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { UploadService } from './upload.service';

const imageMulterOptions = {
  storage: memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
  },
};

@ApiTags('Upload')
@ApiBearerAuth()
@Controller('upload')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UploadController {
  constructor(private readonly uploadService: UploadService) {}

  @Roles(Role.ADMIN, Role.STAFF)
  @Post('image')
  @UseInterceptors(FileInterceptor('file', imageMulterOptions))
  uploadSingle(@UploadedFile() file: Express.Multer.File) {
    return this.uploadService.uploadImage(file, 'shopco/products');
  }

  @Roles(Role.ADMIN, Role.STAFF)
  @Post('images')
  @UseInterceptors(FilesInterceptor('files', 6, imageMulterOptions))
  uploadMultiple(@UploadedFiles() files: Express.Multer.File[]) {
    return this.uploadService.uploadMultipleImages(files);
  }

  @Post('return-evidence')
  @UseInterceptors(FileInterceptor('file', imageMulterOptions))
  uploadReturnEvidence(@UploadedFile() file: Express.Multer.File) {
    return this.uploadService.uploadImage(file, 'shopco/returns');
  }
}
