import { Injectable } from '@nestjs/common';
import { TenancyContext } from '@/modules/Tenancy/TenancyContext.service';
import { FinancialSheetMeta } from '../../common/FinancialSheetMeta';
import { VatScheduleQueryDto } from './VatScheduleQuery.dto';
import { VatScheduleRepository } from './VatScheduleRepository';
import { VatScheduleReport } from './VatSchedule.types';
import { buildVatScheduleWorkbook } from './VatScheduleExcel';
import { buildRamisCsv, ramisFilename } from './VatScheduleCsv';

@Injectable()
export class VatScheduleService {
  constructor(
    private readonly repository: VatScheduleRepository,
    private readonly financialSheetMeta: FinancialSheetMeta,
    private readonly tenancyContext: TenancyContext,
  ) {}

  public async report(query: VatScheduleQueryDto): Promise<VatScheduleReport> {
    const meta = await this.financialSheetMeta.meta();
    const tenant = await this.tenancyContext.getTenantMetadata();
    return this.repository.compute(
      query,
      meta.organizationName,
      tenant?.taxNumber || '',
    );
  }

  public async xlsx(query: VatScheduleQueryDto): Promise<Buffer> {
    const report = await this.report(query);
    return buildVatScheduleWorkbook(report);
  }

  public async csv(query: VatScheduleQueryDto): Promise<{
    csv: string;
    filename: string;
  }> {
    const report = await this.report(query);
    const schedule = query.ramisSchedule || 's01';
    return {
      csv: buildRamisCsv(report, schedule),
      filename: ramisFilename(
        report.meta.organizationTin,
        schedule,
        report.meta.periodCode,
      ),
    };
  }
}
