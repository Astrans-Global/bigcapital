import {
  Controller,
  Get,
  Headers,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';
import { ApiCommonHeaders } from '@/common/decorators/ApiCommonHeaders';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AcceptType } from '@/constants/accept-type';
import { RequirePermission } from '@/modules/Roles/RequirePermission.decorator';
import { PermissionGuard } from '@/modules/Roles/Permission.guard';
import { AuthorizationGuard } from '@/modules/Roles/Authorization.guard';
import { AbilitySubject } from '@/modules/Roles/Roles.types';
import { ReportsAction } from '../../types/Report.types';
import { VatScheduleService } from './VatSchedule.service';
import { VatScheduleQueryDto } from './VatScheduleQuery.dto';

@Controller('reports/vat-schedule')
@ApiTags('Reports')
@ApiCommonHeaders()
@UseGuards(AuthorizationGuard, PermissionGuard)
export class VatScheduleController {
  constructor(private readonly vatSchedule: VatScheduleService) {}

  @Get()
  @RequirePermission(
    ReportsAction.READ_SALES_TAX_LIABILITY_SUMMARY,
    AbilitySubject.Report,
  )
  @ApiOperation({
    summary: 'VAT Schedule (RAMIS S01 / S02 / S04) for the selected period.',
  })
  async get(
    @Query() filter: VatScheduleQueryDto,
    @Res({ passthrough: true }) res: Response,
    @Headers('accept') acceptHeader: string,
  ) {
    const accept = acceptHeader || '';
    if (accept.includes(AcceptType.ApplicationXlsx)) {
      const buffer = await this.vatSchedule.xlsx(filter);
      res.setHeader(
        'Content-Disposition',
        'attachment; filename=vat-schedule.xlsx',
      );
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      );
      res.send(buffer);
      return;
    }
    if (accept.includes(AcceptType.ApplicationCsv)) {
      const { csv, filename } = await this.vatSchedule.csv(filter);
      res.setHeader(
        'Content-Disposition',
        `attachment; filename=${filename}`,
      );
      res.setHeader('Content-Type', 'text/csv');
      res.send(csv);
      return;
    }
    return this.vatSchedule.report(filter);
  }
}
