import { Transform } from 'class-transformer';
import { IsBoolean, IsString, IsUUID, Length, MaxLength, ValidateIf } from 'class-validator';

export class CreateCategoryDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(2, 100)
  name!: string;
  @ValidateIf((_o, v) => v !== undefined) @IsString() @MaxLength(1000) description?: string;
}
export class UpdateCategoryDto {
  @ValidateIf((_o, v) => v !== undefined)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(2, 100)
  name?: string;
  @ValidateIf((_o, v) => v !== undefined) @IsString() @MaxLength(1000) description?: string;
  @ValidateIf((_o, v) => v !== undefined) @IsBoolean() isActive?: boolean;
}
export class CreateServiceDto extends CreateCategoryDto {
  @IsUUID() categoryId!: string;
}
export class UpdateServiceDto extends UpdateCategoryDto {
  @ValidateIf((_o, v) => v !== undefined) @IsUUID() categoryId?: string;
}
