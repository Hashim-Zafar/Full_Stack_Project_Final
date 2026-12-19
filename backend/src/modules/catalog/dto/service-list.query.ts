import { IsOptional, IsUUID } from 'class-validator';
import { PageQuery } from '../../../common/dto/page.query';
export class ServiceListQuery extends PageQuery {
  @IsOptional() @IsUUID() categoryId?: string;
}
