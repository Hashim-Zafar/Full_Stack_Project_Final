import { IsEnum, IsOptional } from 'class-validator';
import { PageQuery } from '../../../common/dto/page.query';
import { EmailOutboxStatus } from '../../../common/enums';
export class EmailLogQuery extends PageQuery {
  @IsOptional() @IsEnum(EmailOutboxStatus) status?: EmailOutboxStatus;
}
