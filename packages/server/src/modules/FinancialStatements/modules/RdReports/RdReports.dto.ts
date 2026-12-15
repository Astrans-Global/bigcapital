import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsPositive,
  IsString,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { RD_BUCKETS, bucketFromLabel } from './RdReports.util';

export class RdMonthQueryDto {
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/)
  month: string;

  @IsOptional()
  @IsString()
  @Matches(/^(all|[1-9]\d{0,8})$/, {
    message: 'areaId must be "all" or a whole number above 0.',
  })
  areaId?: string;

  @IsOptional()
  @IsIn(['json', 'xlsx'])
  format?: string;
}

export class ItemMapRowDto {
  @IsInt()
  @IsPositive()
  itemId: number;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  templateRowKey?: string | null;

  @IsBoolean()
  skipped: boolean;
}

export class SaveItemMapsDto {
  @IsArray()
  @ArrayMaxSize(5000)
  @ValidateNested({ each: true })
  @Type(() => ItemMapRowDto)
  maps: ItemMapRowDto[];
}

export class AreaSettingRowDto {
  @IsInt()
  @IsPositive()
  areaId: number;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  salesPersonName?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  distributorName?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  blockTitle?: string | null;
}

export class SaveAreaSettingsDto {
  @IsArray()
  @ArrayMaxSize(5000)
  @ValidateNested({ each: true })
  @Type(() => AreaSettingRowDto)
  areas: AreaSettingRowDto[];
}

export class BankLabelRowDto {
  @IsInt()
  @IsPositive()
  accountId: number;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  shortName?: string | null;
}

export class SaveBankLabelsDto {
  @IsArray()
  @ArrayMaxSize(5000)
  @ValidateNested({ each: true })
  @Type(() => BankLabelRowDto)
  labels: BankLabelRowDto[];
}

export class BucketRowDto {
  @IsInt()
  @IsPositive()
  subcategoryId: number;

  @IsOptional()
  @IsString()
  @Transform(({ value }) =>
    typeof value === 'string' && value.trim() ? bucketFromLabel(value) ?? value : value,
  )
  @IsIn([...RD_BUCKETS, ''])
  bucket?: string | null;
}

export class SaveBucketsDto {
  @IsArray()
  @ArrayMaxSize(5000)
  @ValidateNested({ each: true })
  @Type(() => BucketRowDto)
  rows: BucketRowDto[];
}

export class GrnPickRowDto {
  @IsInt()
  @IsPositive()
  billId: number;

  @IsOptional()
  @IsInt()
  @IsPositive()
  areaId?: number | null;
}

export class SaveGrnPicksDto {
  @IsArray()
  @ArrayMaxSize(5000)
  @ValidateNested({ each: true })
  @Type(() => GrnPickRowDto)
  picks: GrnPickRowDto[];
}
