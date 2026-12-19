import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsLatitude,
  IsLongitude,
  IsOptional,
  IsNumber,
  Matches,
  IsString,
  IsUUID,
  Length,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { EXPLICIT_TIMEZONE } from '../../../common/helpers/schedule';
import { City, RequestType } from '../../../common/enums';
import {
  DEFAULT_DURATION_MINUTES,
  MAX_DURATION_MINUTES,
  MIN_DURATION_MINUTES,
} from '../constants/request-defaults.constants';

export class CreateRequestDto {
  @ApiProperty({ description: 'ProviderProfile.id chosen by the customer' })
  @IsUUID()
  providerId!: string;

  @ApiProperty()
  @IsUUID()
  serviceId!: string;

  @ApiPropertyOptional({ description: 'Saved address owned by the customer' })
  @IsOptional()
  @IsUUID()
  addressId?: string;

  @ApiPropertyOptional({ description: 'Optional saved family profile owned by the customer' })
  @IsOptional()
  @IsUUID()
  familyMemberId?: string;

  @ApiProperty({ description: 'Person receiving the service (the customer or a family member)' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(2, 100)
  recipientName!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(30)
  recipientPhone?: string;

  @ApiProperty()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(5, 500)
  serviceAddress!: string;

  @ApiProperty({ enum: City })
  @IsEnum(City)
  city!: City;

  @ApiProperty()
  @IsNumber()
  @IsLatitude()
  latitude!: number;

  @ApiProperty()
  @IsNumber()
  @IsLongitude()
  longitude!: number;

  @ApiProperty()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(10, 2000)
  description!: string;

  @ApiProperty({ enum: RequestType })
  @IsEnum(RequestType)
  requestType!: RequestType;

  @ApiPropertyOptional({ description: 'Required future ISO time for SCHEDULED requests only' })
  @ValidateIf(
    (dto: CreateRequestDto) =>
      dto.requestType === RequestType.SCHEDULED || dto.scheduledAt !== undefined,
  )
  @IsDateString({ strict: true })
  @Matches(EXPLICIT_TIMEZONE, { message: 'scheduledAt requires an explicit timezone' })
  scheduledAt?: string;

  @ApiPropertyOptional({ default: DEFAULT_DURATION_MINUTES })
  @IsOptional()
  @IsInt()
  @Min(MIN_DURATION_MINUTES)
  @Max(MAX_DURATION_MINUTES)
  durationMinutes?: number;
}
