import { IsDateString, IsOptional, IsUUID, Matches } from 'class-validator';
import { PageQuery } from '../../../common/dto/page.query';
import { EXPLICIT_TIMEZONE } from '../../../common/helpers/schedule';
export class CustomerHistoryQuery extends PageQuery {
  @IsOptional() @IsDateString({ strict: true }) @Matches(EXPLICIT_TIMEZONE) from?: string;
  @IsOptional() @IsDateString({ strict: true }) @Matches(EXPLICIT_TIMEZONE) to?: string;
  @IsOptional() @IsUUID() familyMemberId?: string;
}
