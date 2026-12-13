import { Knex } from 'knex';
import { Global, Module, Scope } from '@nestjs/common';
import { TENANCY_DB_CONNECTION } from '../TenancyDB/TenancyDB.constants';
import { Item } from '../../../modules/Items/models/Item';
import { Account } from '@/modules/Accounts/models/Account.model';
import { ItemEntry } from '@/modules/TransactionItemEntry/models/ItemEntry';
import { AccountTransaction } from '@/modules/Accounts/models/AccountTransaction.model';
import { Expense } from '@/modules/Expenses/models/Expense.model';
import { ExpenseCategory } from '@/modules/Expenses/models/ExpenseCategory.model';
import { ItemCategory } from '@/modules/ItemCategories/models/ItemCategory.model';
import { ItemSubcategory } from '@/modules/ItemSubcategories/models/ItemSubcategory.model';
import { ItemPriceLot } from '@/modules/ItemPriceLots/models/ItemPriceLot.model';
import { ItemPriceLotReceipt } from '@/modules/ItemPriceLots/models/ItemPriceLotReceipt.model';
import { ItemPriceLotReservation } from '@/modules/ItemPriceLots/models/ItemPriceLotReservation.model';
import { BillVatRecord } from '@/modules/GrnVat/models/BillVatRecord.model';
import { VendorCreditVatRecord } from '@/modules/VendorCredit/models/VendorCreditVatRecord.model';
import { SaleInvoiceVatRecord } from '@/modules/SaleInvoiceVat/models/SaleInvoiceVatRecord.model';
import { SaleInvoiceLinePnl } from '@/modules/SecondaryPnl/models/SaleInvoiceLinePnl.model';
import { CustomerArea } from '@/modules/CustomerAreas/models/CustomerArea.model';
import { SalesAgent } from '@/modules/SalesAgents/models/SalesAgent.model';
import { PdCheque } from '@/modules/PdCheques/models/PdCheque.model';
import { PdChequeEntry } from '@/modules/PdCheques/models/PdChequeEntry.model';
import { BankReconciliation } from '@/modules/BankReconciliation/models/BankReconciliation.model';
import { BankReconciliationLine } from '@/modules/BankReconciliation/models/BankReconciliationLine.model';
import { CustomerRouteCity } from '@/modules/CustomerRouteCities/models/CustomerRouteCity.model';
import { TaxRateModel } from '@/modules/TaxRates/models/TaxRate.model';
import { PdfTemplateModel } from '@/modules/PdfTemplate/models/PdfTemplate';
import { Warehouse } from '@/modules/Warehouses/models/Warehouse.model';
import { ItemWarehouseQuantity } from '@/modules/Warehouses/models/ItemWarehouseQuantity';
import { Branch } from '@/modules/Branches/models/Branch.model';
import { SaleEstimate } from '@/modules/SaleEstimates/models/SaleEstimate';
import { SaleQuotation } from '@/modules/SaleQuotations/models/SaleQuotation';
import { Customer } from '@/modules/Customers/models/Customer';
import { Contact } from '@/modules/Contacts/models/Contact';
import { Document } from '@/modules/ChromiumlyTenancy/models/Document';
import { DocumentLink } from '@/modules/ChromiumlyTenancy/models/DocumentLink';
import { Vendor } from '@/modules/Vendors/models/Vendor';
import { Bill } from '@/modules/Bills/models/Bill';
import { BillPayment } from '@/modules/BillPayments/models/BillPayment';
import { BillPaymentEntry } from '@/modules/BillPayments/models/BillPaymentEntry';
import { BillLandedCostEntry } from '@/modules/BillLandedCosts/models/BillLandedCostEntry';
import { BillLandedCost } from '@/modules/BillLandedCosts/models/BillLandedCost';
import { VendorCreditAppliedBill } from '@/modules/VendorCreditsApplyBills/models/VendorCreditAppliedBill';
import { SaleInvoice } from '@/modules/SaleInvoices/models/SaleInvoice';
import { PaymentIntegration } from '@/modules/StripePayment/models/PaymentIntegration.model';
import { PaymentReceivedEntry } from '@/modules/PaymentReceived/models/PaymentReceivedEntry';
import { CreditNoteAppliedInvoice } from '@/modules/CreditNotesApplyInvoice/models/CreditNoteAppliedInvoice';
import { CreditNote } from '@/modules/CreditNotes/models/CreditNote';
import { SaleReceipt } from '@/modules/SaleReceipts/models/SaleReceipt';
import { ManualJournal } from '@/modules/ManualJournals/models/ManualJournal';
import { ManualJournalEntry } from '@/modules/ManualJournals/models/ManualJournalEntry';
import { RefundCreditNote } from '@/modules/CreditNoteRefunds/models/RefundCreditNote';
import { VendorCredit } from '@/modules/VendorCredit/models/VendorCredit';
import { RefundVendorCredit } from '@/modules/VendorCreditsRefund/models/RefundVendorCredit';
import { PaymentReceived } from '@/modules/PaymentReceived/models/PaymentReceived';
import { Model } from 'objection';
import { ClsModule } from 'nestjs-cls';
import { TenantUser } from './models/TenantUser.model';
import {
  RdAreaSetting,
  RdBankLabel,
  RdItemTemplateMap,
  RdPrimaryGrnPick,
  RdReportTemplate,
  RdSubcategoryBucket,
} from '@/modules/FinancialStatements/modules/RdReports/RdReports.models';

const models = [
  Item,
  Account,
  ItemEntry,
  AccountTransaction,
  Expense,
  ExpenseCategory,
  ItemCategory,
  ItemSubcategory,
  ItemPriceLot,
  ItemPriceLotReceipt,
  ItemPriceLotReservation,
  BillVatRecord,
  VendorCreditVatRecord,
  SaleInvoiceVatRecord,
  SaleInvoiceLinePnl,
  CustomerArea,
  SalesAgent,
  PdCheque,
  PdChequeEntry,
  BankReconciliation,
  BankReconciliationLine,
  CustomerRouteCity,
  TaxRateModel,
  PdfTemplateModel,
  Warehouse,
  ItemWarehouseQuantity,
  Branch,
  SaleEstimate,
  SaleQuotation,
  Customer,
  Contact,
  Document,
  DocumentLink,
  Vendor,
  Bill,
  BillPayment,
  BillPaymentEntry,
  BillLandedCost,
  BillLandedCostEntry,
  VendorCreditAppliedBill,
  SaleInvoice,
  CreditNoteAppliedInvoice,
  CreditNote,
  RefundCreditNote,
  SaleReceipt,
  ManualJournal,
  ManualJournalEntry,
  VendorCredit,
  VendorCreditAppliedBill,
  RefundVendorCredit,
  PaymentIntegration,
  PaymentReceived,
  PaymentReceivedEntry,
  TenantUser,
  RdItemTemplateMap,
  RdAreaSetting,
  RdPrimaryGrnPick,
  RdBankLabel,
  RdSubcategoryBucket,
  RdReportTemplate,
];

/**
 * Decorator factory that registers a model with the tenancy system.
 * @param model The model class to register
 */
export function RegisterTenancyModel(model: typeof Model) {
  return ClsModule.forFeatureAsync({
    provide: model.name,
    inject: [TENANCY_DB_CONNECTION],
    global: true,
    useFactory: (tenantKnex: () => Knex) => () => {
      return model.bindKnex(tenantKnex());
    },
    strict: true,
    type: 'function',
  });
}

// Register all models using the decorator
const modelProviders = models.map((model) => RegisterTenancyModel(model));

@Global()
@Module({
  imports: [...modelProviders],
  exports: [...modelProviders],
})
export class TenancyModelsModule {}
