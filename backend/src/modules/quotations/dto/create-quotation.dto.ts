import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  MAX_ITEM_QUANTITY,
  MAX_QUOTATION_ITEMS,
  MAX_UNIT_PRICE,
} from '../constants/quotation.constants';

export class QuotationItemDto {
  @ApiProperty({ example: 'Replace kitchen tap cartridge' })
  @IsString()
  @Length(2, 200)
  description!: string;

  @ApiProperty({ minimum: 1, maximum: MAX_ITEM_QUANTITY })
  @IsInt()
  @Min(1)
  @Max(MAX_ITEM_QUANTITY)
  quantity!: number;

  @ApiProperty({
    description: 'PKR minor units (100 = Rs. 1)',
    minimum: 0,
    maximum: MAX_UNIT_PRICE,
  })
  @IsInt()
  @Min(0)
  @Max(MAX_UNIT_PRICE)
  unitPrice!: number;
}

export class CreateQuotationDto {
  @ApiProperty({ type: [QuotationItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_QUOTATION_ITEMS)
  @ValidateNested({ each: true })
  @Type(() => QuotationItemDto)
  items!: QuotationItemDto[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}
