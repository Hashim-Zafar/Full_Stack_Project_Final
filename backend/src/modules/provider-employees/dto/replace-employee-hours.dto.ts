import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, ValidateNested } from 'class-validator';
import { WorkingHourDto } from '../../providers/dto/working-hours.dto';

export class ReplaceEmployeeHoursDto {
  @ApiProperty({ type: [WorkingHourDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(56)
  @ValidateNested({ each: true })
  @Type(() => WorkingHourDto)
  slots!: WorkingHourDto[];
}
