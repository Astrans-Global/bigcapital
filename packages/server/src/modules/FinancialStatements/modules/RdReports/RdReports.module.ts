import { Module } from '@nestjs/common';
import { TenancyModule } from '@/modules/Tenancy/Tenancy.module';
import { FinancialSheetCommonModule } from '../../common/FinancialSheetCommon.module';
import { RdReportsController } from './RdReports.controller';
import { RdSettingsService } from './RdSettings.service';
import { RdCollectionService } from './RdCollection.service';
import { RdSalesService } from './RdSales.service';
import { RdBreakdownService } from './RdBreakdown.service';

@Module({
  imports: [TenancyModule, FinancialSheetCommonModule],
  controllers: [RdReportsController],
  providers: [
    RdSettingsService,
    RdCollectionService,
    RdSalesService,
    RdBreakdownService,
  ],
})
export class RdReportsModule {}
