import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsString,
  IsUUID,
  Length,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { WorkingHourDto } from '../../providers/dto/working-hours.dto';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateEmployeeDto {
  @ApiProperty()
  @Transform(trim)
  @IsString()
  @Length(2, 100)
  name!: string;

  @ApiPropertyOptional({ description: 'Visible only to the provider; never shown to customers' })
  @ValidateIf((_o, value) => value !== undefined && value !== null)
  @Transform(trim)
  @IsString()
  @MaxLength(30)
  phone?: string | null;

  @ApiProperty({
    description: 'Services this employee performs; each must be offered by the provider',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  serviceIds!: string[];

  @ApiProperty({ type: [WorkingHourDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(56)
  @ValidateNested({ each: true })
  @Type(() => WorkingHourDto)
  workingHours!: WorkingHourDto[];
}
