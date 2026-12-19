import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional } from 'class-validator';

export class AnalyticsQueryDto {
  @ApiPropertyOptional({ description: 'Inclusive start (ISO date-time)' })
  @IsOptional()
  @IsDateString({ strict: true })
  from?: string;

  @ApiPropertyOptional({ description: 'Exclusive end (ISO date-time)' })
  @IsOptional()
  @IsDateString({ strict: true })
  to?: string;
}
