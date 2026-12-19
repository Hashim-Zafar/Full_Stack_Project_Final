import { Transform } from 'class-transformer';
import { IsEnum, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { ProviderApplicationStatus } from '../../../common/enums';
import { PageQuery } from '../../../common/dto/page.query';
export class ApplicationListQuery extends PageQuery {
  @IsOptional() @IsEnum(ProviderApplicationStatus) status?: ProviderApplicationStatus;
}
export class ApplicationDecisionDto {
  @IsIn([ProviderApplicationStatus.APPROVED, ProviderApplicationStatus.REJECTED])
  status!: ProviderApplicationStatus.APPROVED | ProviderApplicationStatus.REJECTED;
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(500)
  note?: string;
}
