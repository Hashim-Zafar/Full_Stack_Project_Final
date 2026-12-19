import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsString, Matches, MaxLength, ValidateIf } from 'class-validator';
import { EXPLICIT_TIMEZONE } from '../../../common/helpers/schedule';

export class CreateTimeOffDto {
  @ApiProperty({ example: '2027-01-10T09:00:00+05:00' })
  @IsString()
  @Matches(EXPLICIT_TIMEZONE, { message: 'startsAt requires an explicit timezone' })
  startsAt!: string;

  @ApiProperty({ example: '2027-01-12T18:00:00+05:00' })
  @IsString()
  @Matches(EXPLICIT_TIMEZONE, { message: 'endsAt requires an explicit timezone' })
  endsAt!: string;

  @ApiPropertyOptional()
  @ValidateIf((_o, value) => value !== undefined && value !== null)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(300)
  reason?: string | null;
}
