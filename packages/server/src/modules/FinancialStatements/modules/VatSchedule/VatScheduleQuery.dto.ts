import { IsDateString, IsIn, IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class VatScheduleQueryDto {
  @IsDateString()
  @ApiPropertyOptional({ example: '2026-08-01' })
  fromDate: string;

  @IsDateString()
  @ApiPropertyOptional({ example: '2026-08-31' })
  toDate: string;

  @IsOptional()
  @IsIn(['monthly', 'quarterly'])
  @ApiPropertyOptional({ enum: ['monthly', 'quarterly'], default: 'monthly' })
  periodKind?: 'monthly' | 'quarterly';

  @IsOptional()
  @IsIn(['s01', 's02', 's04'])
  @IsString()
  @ApiPropertyOptional({ enum: ['s01', 's02', 's04'] })
  ramisSchedule?: 's01' | 's02' | 's04';
}
