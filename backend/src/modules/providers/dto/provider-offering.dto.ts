import { IsInt, IsUUID, Max, Min, ValidateIf } from 'class-validator';

export class UpdateProviderOfferingDto {
  @ValidateIf((_o, v) => v !== undefined) @IsInt() @Min(0) @Max(2147483647) inspectionFee?: number;
  @ValidateIf((_o, v) => v !== undefined && v !== null)
  @IsInt()
  @Min(0)
  @Max(2147483647)
  minPrice?: number | null;
  @ValidateIf((_o, v) => v !== undefined && v !== null)
  @IsInt()
  @Min(0)
  @Max(2147483647)
  maxPrice?: number | null;
}
export class CreateProviderOfferingDto extends UpdateProviderOfferingDto {
  @IsUUID() serviceId!: string;
}
