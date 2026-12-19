import { IsEnum, IsOptional } from 'class-validator';
import { PageQuery } from '../../../common/dto/page.query';
import { AccountStatus, UserRole, VerificationStatus } from '../../../common/enums';

export class AdminUsersQuery extends PageQuery {
  @IsOptional() @IsEnum(UserRole) role?: UserRole;
  @IsOptional() @IsEnum(AccountStatus) accountStatus?: AccountStatus;
}
export class AdminProvidersQuery extends PageQuery {
  @IsOptional() @IsEnum(VerificationStatus) verificationStatus?: VerificationStatus;
}
