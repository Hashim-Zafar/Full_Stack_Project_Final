import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEnum,
  IsString,
  IsUUID,
  Length,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { ProviderEmployeeStatus } from '../../../common/enums';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

/** Every field optional. There is no hard delete: deactivate instead. */
export class UpdateEmployeeDto {
  @ApiPropertyOptional()
  @ValidateIf((_o, value) => value !== undefined)
  @Transform(trim)
  @IsString()
  @Length(2, 100)
  name?: string;

  @ApiPropertyOptional({ nullable: true })
  @ValidateIf((_o, value) => value !== undefined && value !== null)
  @Transform(trim)
  @IsString()
  @MaxLength(30)
  phone?: string | null;

  @ApiPropertyOptional({ enum: ProviderEmployeeStatus })
  @ValidateIf((_o, value) => value !== undefined)
  @IsEnum(ProviderEmployeeStatus)
  status?: ProviderEmployeeStatus;

  @ApiPropertyOptional({ description: 'On-call switch for immediate jobs' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsBoolean()
  isAvailableNow?: boolean;

  @ApiPropertyOptional({ description: 'Replaces the full skill set' })
  @ValidateIf((_o, value) => value !== undefined)
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  serviceIds?: string[];
}
