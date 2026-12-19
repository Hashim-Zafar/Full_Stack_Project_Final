import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEmail,
  IsEnum,
  IsInt,
  IsLatitude,
  IsLongitude,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { City, DemoDocumentType, ProviderBusinessType } from '../../../common/enums';
const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
export class ApplicationOfferingDto {
  @IsUUID() serviceId!: string;
  @IsInt() @Min(0) @Max(2147483647) inspectionFee!: number;
  @IsOptional() @IsInt() @Min(0) @Max(2147483647) minPrice?: number | null;
  @IsOptional() @IsInt() @Min(0) @Max(2147483647) maxPrice?: number | null;
}
export class ApplicationHourDto {
  @IsInt() @Min(0) @Max(6) dayOfWeek!: number;
  @Matches(/^([01][0-9]|2[0-3]):[0-5][0-9]$/) startTime!: string;
  @Matches(/^([01][0-9]|2[0-3]):[0-5][0-9]$/) endTime!: string;
}
export class ProviderApplicationDto {
  @Transform(trim) @IsEmail() @MaxLength(254) email!: string;
  @IsString() @Length(8, 72) password!: string;
  @Transform(trim) @IsString() @Length(2, 100) name!: string;
  @Transform(trim) @IsString() @Length(3, 30) phone!: string;
  @IsEnum(ProviderBusinessType) businessType!: ProviderBusinessType;
  @ValidateIf((o) => o.businessType === ProviderBusinessType.TEAM || o.businessName !== undefined)
  @Transform(trim)
  @IsString()
  @Length(2, 100)
  businessName?: string;
  @Transform(trim) @IsString() @Length(3, 500) businessAddress!: string;
  @Transform(trim) @IsString() @Length(10, 2000) description!: string;
  @IsInt() @Min(0) @Max(70) experienceYears!: number;
  @IsEnum(City) city!: City;
  @IsNumber() @IsLatitude() latitude!: number;
  @IsNumber() @IsLongitude() longitude!: number;
  @IsNumber() @Min(0.5) @Max(100) serviceRadiusKm!: number;
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => ApplicationOfferingDto)
  services!: ApplicationOfferingDto[];
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(56)
  @ValidateNested({ each: true })
  @Type(() => ApplicationHourDto)
  workingHours!: ApplicationHourDto[];
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(3)
  @IsEnum(DemoDocumentType, { each: true })
  documentTypes!: DemoDocumentType[];
}
