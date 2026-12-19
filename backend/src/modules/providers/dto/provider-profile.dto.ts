import {
  IsEnum,
  IsInt,
  IsLatitude,
  IsLongitude,
  IsNumber,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  IsBoolean,
} from 'class-validator';
import { City } from '../../../common/enums';

export class UpdateProviderProfileDto {
  @ValidateIf((_o, v) => v !== undefined) @IsString() @MaxLength(2000) description?: string;
  @ValidateIf((_o, v) => v !== undefined) @IsInt() @Min(0) @Max(70) experienceYears?: number;
  @ValidateIf((_o, v) => v !== undefined) @IsEnum(City) city?: City;
  @ValidateIf((_o, v) => v !== undefined) @IsNumber() @IsLatitude() latitude?: number;
  @ValidateIf((_o, v) => v !== undefined) @IsNumber() @IsLongitude() longitude?: number;
  @ValidateIf((_o, v) => v !== undefined) @IsNumber() @Min(0.5) @Max(100) serviceRadiusKm?: number;
}
export class AvailabilityStatusDto {
  @IsBoolean() isOnline!: boolean;
}
