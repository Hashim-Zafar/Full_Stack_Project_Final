import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { PageQuery } from '../../../common/dto/page.query';
import { ProviderEmployeeStatus } from '../../../common/enums';

export class EmployeeQueryDto extends PageQuery {
  @ApiPropertyOptional({ enum: ProviderEmployeeStatus })
  @IsOptional()
  @IsEnum(ProviderEmployeeStatus)
  status?: ProviderEmployeeStatus;
}
