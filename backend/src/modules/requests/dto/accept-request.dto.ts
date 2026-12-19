import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';

export class AcceptRequestDto {
  @ApiPropertyOptional({
    description: 'Required for TEAM providers; omit for independent providers',
  })
  @IsOptional()
  @IsUUID()
  employeeId?: string;
}
