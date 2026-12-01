import { Module } from '@nestjs/common';
import { TenancyModule } from '@/modules/Tenancy/Tenancy.module';
import { SaleInvoiceVatModule } from '@/modules/SaleInvoiceVat/SaleInvoiceVat.module';
import { FinancialSheetCommonModule } from '../../common/FinancialSheetCommon.module';
import { VatScheduleRepository } from './VatScheduleRepository';
import { VatScheduleService } from './VatSchedule.service';
import { VatScheduleController } from './VatSchedule.controller';

@Module({
  imports: [TenancyModule, FinancialSheetCommonModule, SaleInvoiceVatModule],
  controllers: [VatScheduleController],
  providers: [VatScheduleRepository, VatScheduleService],
})
export class VatScheduleModule {}
