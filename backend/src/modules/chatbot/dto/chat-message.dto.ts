import { Transform } from 'class-transformer';
import { IsString, Length } from 'class-validator';

export class ChatMessageDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(1, 600)
  message!: string;
}
