import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsISO8601,
  IsLatitude,
  IsLongitude,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Matches,
  Min,
} from 'class-validator';
import { PageQuery } from '../../../common/dto/page.query';
import { City, RequestType } from '../../../common/enums';
import { EXPLICIT_TIMEZONE } from '../../../common/helpers/schedule';
import {
  DEFAULT_DURATION_MINUTES,
  MIN_DURATION_MINUTES,
  MAX_DURATION_MINUTES,
} from '../../../common/constants/booking.constants';

export enum ProviderSort {
  RECOMMENDED = 'recommended',
  DISTANCE = 'distance',
  RATING = 'rating',
  PRICE = 'price',
}
export class DiscoveryQuery extends PageQuery {
  @IsOptional() @IsString() @MaxLength(100) search?: string;
  @IsOptional() @IsEnum(City) city?: City;
  @IsOptional() @IsUUID() serviceId?: string;
  @IsOptional() @IsUUID() categoryId?: string;
  @IsOptional() @Type(() => Number) @IsNumber() @IsLatitude() latitude?: number;
  @IsOptional() @Type(() => Number) @IsNumber() @IsLongitude() longitude?: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0.1) @Max(100) maxDistanceKm?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(2147483647) budget?: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) @Max(5) minRating?: number;
  @IsOptional()
  @Transform(({ value }) => (value === 'true' ? true : value === 'false' ? false : value))
  @IsBoolean()
  onlineOnly?: boolean;
  @IsOptional() @IsEnum(RequestType) requestType?: RequestType;
  @IsOptional()
  @IsISO8601({ strict: true })
  @Matches(EXPLICIT_TIMEZONE, {
    message: 'scheduledAt requires an explicit timezone',
  })
  scheduledAt?: string;
  @Type(() => Number)
  @IsInt()
  @Min(MIN_DURATION_MINUTES)
  @Max(MAX_DURATION_MINUTES)
  durationMinutes = DEFAULT_DURATION_MINUTES;
  @IsEnum(ProviderSort) sort = ProviderSort.RECOMMENDED;
}
