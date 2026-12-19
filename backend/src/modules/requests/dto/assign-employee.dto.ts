import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class AssignEmployeeDto {
  @ApiProperty()
  @IsUUID()
  employeeId!: string;
}
