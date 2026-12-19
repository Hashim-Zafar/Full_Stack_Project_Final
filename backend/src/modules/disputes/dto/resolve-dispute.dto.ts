import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsString, Length } from 'class-validator';
import { DISPUTE_FINAL_STATUSES, DisputeFinalStatus } from '../constants/dispute.constants';

export class ResolveDisputeDto {
  @ApiProperty({ enum: DISPUTE_FINAL_STATUSES })
  @IsIn(DISPUTE_FINAL_STATUSES)
  status!: DisputeFinalStatus;

  @ApiProperty({ minLength: 5, maxLength: 2000 })
  @IsString()
  @Length(5, 2000)
  resolution!: string;
}
