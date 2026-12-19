import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsLatitude,
  IsLongitude,
  IsNumber,
  IsString,
  Length,
  ValidateIf,
} from 'class-validator';
import { City } from '../../../common/enums';

export class CreateAddressDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(1, 60)
  label!: string;
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(3, 300)
  address!: string;
  @IsEnum(City) city!: City;
  @IsNumber() @IsLatitude() latitude!: number;
  @IsNumber() @IsLongitude() longitude!: number;
}

export class UpdateAddressDto {
  @ValidateIf((_o, v) => v !== undefined)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(1, 60)
  label?: string;
  @ValidateIf((_o, v) => v !== undefined)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(3, 300)
  address?: string;
  @ValidateIf((_o, v) => v !== undefined) @IsEnum(City) city?: City;
  @ValidateIf((_o, v) => v !== undefined) @IsNumber() @IsLatitude() latitude?: number;
  @ValidateIf((_o, v) => v !== undefined) @IsNumber() @IsLongitude() longitude?: number;
}
