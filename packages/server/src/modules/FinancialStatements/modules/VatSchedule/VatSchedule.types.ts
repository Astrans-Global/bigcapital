export interface VatScheduleLine {
  serialNo: number;
  invoiceDate: string;
  taxInvoiceNo: string;
  tin: string;
  name: string;
  description: string;
  valueOfSupply: number;
  vatAmount: number;
  vatRatePercent: number;
  flags: string[];
}

export interface VatScheduleS02Line extends VatScheduleLine {
  disallowedVatAmount: number;
}

export interface VatScheduleS04Line {
  serialNo: number;
  tin: string;
  invoiceDate: string;
  invoiceNo: string;
  noteKind: 'Credit' | 'Debit';
  noteDate: string;
  noteNo: string;
  valueOfNote: number;
  vatAmount: number;
  issuedByMe: 'Y' | 'N';
  flags: string[];
}

export interface VatScheduleSummary {
  vatCustomerSupplies: number;
  vatCustomerVat: number;
  inclusiveSupplies: number;
  inclusiveVat: number;
  outputVat: number;
  inputVat: number;
  disallowedVat: number;
  issuedCreditNoteVat: number;
  supplierCreditNoteVat: number;
  supplierDebitNoteVat: number;
  netPayable: number;
  s01VatCustomerCount: number;
  s01InclusiveCount: number;
  s02Count: number;
  s04Count: number;
}

export interface VatScheduleReport {
  query: {
    fromDate: string;
    toDate: string;
    periodKind: 'monthly' | 'quarterly';
  };
  meta: {
    organizationName: string;
    organizationTin: string;
    periodCode: string;
    sheetName: string;
  };
  summary: VatScheduleSummary;
  s01VatCustomers: VatScheduleLine[];
  s01InclusiveDetail: VatScheduleLine[];
  s01InclusiveRamis: VatScheduleLine[];
  s01Ramis: VatScheduleLine[];
  s02: VatScheduleS02Line[];
  s04: VatScheduleS04Line[];
}
