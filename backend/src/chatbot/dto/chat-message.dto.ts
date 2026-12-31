import { Type } from 'class-transformer';
import {
  IsArray,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class ChatHistoryItemDto {
  @IsIn(['user', 'model'])
  role: 'user' | 'model';

  @IsString()
  text: string;
}

export class ChatMessageDto {
  @IsString()
  @MinLength(1, { message: 'Vui lòng nhập nội dung tin nhắn' })
  @MaxLength(1000, { message: 'Tin nhắn tối đa 1000 ký tự' })
  message: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ChatHistoryItemDto)
  history?: ChatHistoryItemDto[];
}
