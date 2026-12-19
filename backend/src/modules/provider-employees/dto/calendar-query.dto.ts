import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID, Matches } from 'class-validator';
import { EXPLICIT_TIMEZONE } from '../../../common/helpers/schedule';

export class CalendarQueryDto {
  @ApiProperty({ example: '2027-01-01T00:00:00+05:00' })
  @IsString()
  @Matches(EXPLICIT_TIMEZONE, { message: 'from requires an explicit timezone' })
  from!: string;

  @ApiProperty({ example: '2027-01-31T23:59:59+05:00' })
  @IsString()
  @Matches(EXPLICIT_TIMEZONE, { message: 'to requires an explicit timezone' })
  to!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  employeeId?: string;
}

export class ActiveJobsQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  employeeId?: string;
}
