import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsString, Length, MaxLength, ValidateIf } from 'class-validator';
import { ProviderBusinessType } from '../../../common/enums';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class UpdateBusinessDto {
  @ApiProperty({ enum: ProviderBusinessType })
  @IsEnum(ProviderBusinessType)
  businessType!: ProviderBusinessType;

  @ApiPropertyOptional({ description: 'Required for TEAM' })
  @ValidateIf((_o, value) => value !== undefined && value !== null)
  @Transform(trim)
  @IsString()
  @Length(2, 120)
  businessName?: string | null;

  @ApiPropertyOptional()
  @ValidateIf((_o, value) => value !== undefined && value !== null)
  @Transform(trim)
  @IsString()
  @MaxLength(300)
  businessAddress?: string | null;
}
