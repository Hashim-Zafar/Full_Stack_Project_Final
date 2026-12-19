import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsUUID } from 'class-validator';
import { RequestStatus } from '../../../common/enums';
import { PaginationQueryDto } from '../../workflow/shared/dto/pagination-query.dto';

export class RequestQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: RequestStatus })
  @IsOptional()
  @IsEnum(RequestStatus)
  status?: RequestStatus;

  @ApiPropertyOptional({ description: 'Provider and admin only: jobs assigned to this employee' })
  @IsOptional()
  @IsUUID()
  employeeId?: string;

  @IsOptional() @IsUUID() familyMemberId?: string;
}
