import { Transform } from 'class-transformer';
import {
  Equals,
  IsEnum,
  IsLatitude,
  IsLongitude,
  IsNumber,
  IsOptional,
  IsString,
  Length,
  MaxLength,
} from 'class-validator';
import { City } from '../../../common/enums';
const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
export class FamilyMemberDto {
  @Transform(trim) @IsString() @Length(2, 100) name!: string;
  @Transform(trim) @IsString() @Length(1, 60) relationship!: string;
  @Transform(trim) @IsOptional() @IsString() @MaxLength(30) phone?: string | null;
  @Transform(trim) @IsString() @Length(5, 500) address!: string;
  @IsEnum(City) city!: City;
  @IsNumber() @IsLatitude() latitude!: number;
  @IsNumber() @IsLongitude() longitude!: number;
  @Equals(true, { message: 'Confirm you have permission to save these contact details' })
  consentConfirmed!: true;
}
