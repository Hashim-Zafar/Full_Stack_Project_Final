import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class QuotationDecisionDto {
  @ApiPropertyOptional({ description: 'Optional note shown to the provider' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}
