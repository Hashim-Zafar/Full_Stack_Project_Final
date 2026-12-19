import { IsEnum, IsIn, IsString, MaxLength, ValidateIf } from 'class-validator';
import { AccountStatus, VerificationStatus } from '../../../common/enums';

export class VerificationDto {
  @IsIn([
    VerificationStatus.APPROVED,
    VerificationStatus.REJECTED,
    VerificationStatus.SUSPENDED,
    VerificationStatus.PENDING,
  ])
  verificationStatus!: VerificationStatus;
  @ValidateIf((_o, v) => v !== undefined) @IsString() @MaxLength(500) note?: string;
}
export class UpdateAccountStatusDto {
  @IsEnum(AccountStatus) accountStatus!: AccountStatus;
  @ValidateIf((_o, v) => v !== undefined) @IsString() @MaxLength(500) note?: string;
}
