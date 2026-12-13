import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  ValidateNested,
} from 'class-validator';
import { RD_BUCKETS } from './RdReports.util';

export class RdMonthQueryDto {
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/)
  month: string;

  @IsOptional()
  @IsString()
  areaId?: string;

  @IsOptional()
  @IsIn(['json', 'xlsx'])
  format?: string;
}

export class ItemMapRowDto {
  @IsInt()
  itemId: number;

  @IsOptional()
  @IsString()
  templateRowKey?: string | null;

  @IsBoolean()
  skipped: boolean;
}

export class SaveItemMapsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ItemMapRowDto)
  maps: ItemMapRowDto[];
}

export class AreaSettingRowDto {
  @IsInt()
  areaId: number;

  @IsOptional()
  @IsString()
  salesPersonName?: string | null;

  @IsOptional()
  @IsString()
  distributorName?: string | null;

  @IsOptional()
  @IsString()
  blockTitle?: string | null;
}

export class SaveAreaSettingsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AreaSettingRowDto)
  areas: AreaSettingRowDto[];
}

export class BankLabelRowDto {
  @IsInt()
  accountId: number;

  @IsOptional()
  @IsString()
  shortName?: string | null;
}

export class SaveBankLabelsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BankLabelRowDto)
  labels: BankLabelRowDto[];
}

export class BucketRowDto {
  @IsInt()
  subcategoryId: number;

  @IsOptional()
  @IsString()
  @IsIn([...RD_BUCKETS, ''])
  bucket?: string | null;
}

export class SaveBucketsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BucketRowDto)
  rows: BucketRowDto[];
}

export class GrnPickRowDto {
  @IsInt()
  billId: number;

  @IsOptional()
  @IsInt()
  areaId?: number | null;
}

export class SaveGrnPicksDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => GrnPickRowDto)
  picks: GrnPickRowDto[];
}
