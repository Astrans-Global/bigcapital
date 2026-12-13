import { Module } from '@nestjs/common';
import { PurchasesByItemsModule } from './modules/PurchasesByItems/PurchasesByItems.module';
import { CustomerBalanceSummaryModule } from './modules/CustomerBalanceSummary/CustomerBalanceSummary.module';
import { SalesByItemsModule } from './modules/SalesByItems/SalesByItems.module';
import { GeneralLedgerModule } from './modules/GeneralLedger/GeneralLedger.module';
import { TrialBalanceSheetModule } from './modules/TrialBalanceSheet/TrialBalanceSheet.module';
import { TransactionsByVendorModule } from './modules/TransactionsByVendor/TransactionsByVendor.module';
import { TransactionsByCustomerModule } from './modules/TransactionsByCustomer/TransactionsByCustomer.module';
import { TransactionsByReferenceModule } from './modules/TransactionsByReference/TransactionByReference.module';
import { ARAgingSummaryModule } from './modules/ARAgingSummary/ARAgingSummary.module';
import { InvoiceAgingModule } from './modules/InvoiceAging/InvoiceAging.module';
import { APAgingSummaryModule } from './modules/APAgingSummary/APAgingSummary.module';
import { InventoryItemDetailsModule } from './modules/InventoryItemDetails/InventoryItemDetails.module';
import { InventoryValuationSheetModule } from './modules/InventoryValuationSheet/InventoryValuationSheet.module';
import { SalesTaxLiabilityModule } from './modules/SalesTaxLiabilitySummary/SalesTaxLiability.module';
import { VatScheduleModule } from './modules/VatSchedule/VatSchedule.module';
import { RdReportsModule } from './modules/RdReports/RdReports.module';
import { JournalSheetModule } from './modules/JournalSheet/JournalSheet.module';
import { ProfitLossSheetModule } from './modules/ProfitLossSheet/ProfitLossSheet.module';
import { CashflowStatementModule } from './modules/CashFlowStatement/CashflowStatement.module';
import { VendorBalanceSummaryModule } from './modules/VendorBalanceSummary/VendorBalanceSummary.module';
import { BalanceSheetModule } from './modules/BalanceSheet/BalanceSheet.module';

@Module({
  imports: [
    BalanceSheetModule,
    PurchasesByItemsModule,
    CustomerBalanceSummaryModule,
    VendorBalanceSummaryModule,
    SalesByItemsModule,
    GeneralLedgerModule,
    TrialBalanceSheetModule,
    TransactionsByVendorModule,
    TransactionsByCustomerModule,
    TransactionsByReferenceModule,
    ARAgingSummaryModule,
    InvoiceAgingModule,
    APAgingSummaryModule,
    InventoryItemDetailsModule,
    InventoryValuationSheetModule,
    SalesTaxLiabilityModule,
    VatScheduleModule,
    RdReportsModule,
    JournalSheetModule,
    ProfitLossSheetModule,
    CashflowStatementModule,
  ],
})
export class FinancialStatementsModule {}
