import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsInt, Matches, Max, Min, ValidateNested } from 'class-validator';

export class WorkingHourDto {
  @IsInt() @Min(0) @Max(6) dayOfWeek!: number;
  @Matches(/^([01][0-9]|2[0-3]):[0-5][0-9]$/) startTime!: string;
  @Matches(/^([01][0-9]|2[0-3]):[0-5][0-9]$/) endTime!: string;
}
export class ReplaceWorkingHoursDto {
  @IsArray()
  @ArrayMaxSize(56)
  @ValidateNested({ each: true })
  @Type(() => WorkingHourDto)
  slots!: WorkingHourDto[];
}
