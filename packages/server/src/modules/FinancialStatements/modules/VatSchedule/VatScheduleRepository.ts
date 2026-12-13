import { Inject, Injectable } from '@nestjs/common';
import { SaleInvoice } from '@/modules/SaleInvoices/models/SaleInvoice';
import { SaleInvoiceVatRecord } from '@/modules/SaleInvoiceVat/models/SaleInvoiceVatRecord.model';
import { RecordSaleInvoiceVatFromInvoiceService } from '@/modules/SaleInvoiceVat/RecordSaleInvoiceVatFromInvoice.service';
import { BillVatRecord } from '@/modules/GrnVat/models/BillVatRecord.model';
import { CreditNote } from '@/modules/CreditNotes/models/CreditNote';
import { CreditNoteAppliedInvoice } from '@/modules/CreditNotesApplyInvoice/models/CreditNoteAppliedInvoice';
import { VendorCredit } from '@/modules/VendorCredit/models/VendorCredit';
import { VendorCreditVatRecord } from '@/modules/VendorCredit/models/VendorCreditVatRecord.model';
import { VendorCreditAppliedBill } from '@/modules/VendorCreditsApplyBills/models/VendorCreditAppliedBill';
import { TenantModelProxy } from '@/modules/System/models/TenantBaseModel';
import { VatScheduleQueryDto } from './VatScheduleQuery.dto';
import {
  IRD_INCLUSIVE_TIN,
  isoDate,
  money2,
  ramisPeriodCode,
} from './VatSchedulePeriod';
import {
  VatScheduleLine,
  VatScheduleReport,
  VatScheduleS02Line,
  VatScheduleS04Line,
  VatScheduleSummary,
} from './VatSchedule.types';

@Injectable()
export class VatScheduleRepository {
  constructor(
    @Inject(SaleInvoice.name)
    private readonly saleInvoiceModel: TenantModelProxy<typeof SaleInvoice>,

    @Inject(SaleInvoiceVatRecord.name)
    private readonly saleVatModel: TenantModelProxy<
      typeof SaleInvoiceVatRecord
    >,

    @Inject(BillVatRecord.name)
    private readonly billVatModel: TenantModelProxy<typeof BillVatRecord>,

    @Inject(CreditNote.name)
    private readonly creditNoteModel: TenantModelProxy<typeof CreditNote>,

    @Inject(CreditNoteAppliedInvoice.name)
    private readonly appliedInvoiceModel: TenantModelProxy<
      typeof CreditNoteAppliedInvoice
    >,

    @Inject(VendorCredit.name)
    private readonly vendorCreditModel: TenantModelProxy<typeof VendorCredit>,

    @Inject(VendorCreditVatRecord.name)
    private readonly supplierVatModel: TenantModelProxy<
      typeof VendorCreditVatRecord
    >,

    @Inject(VendorCreditAppliedBill.name)
    private readonly appliedBillModel: TenantModelProxy<
      typeof VendorCreditAppliedBill
    >,

    private readonly recordSaleVat: RecordSaleInvoiceVatFromInvoiceService,
  ) {}

  public async compute(
    query: VatScheduleQueryDto,
    organizationName: string,
    organizationTin: string,
  ): Promise<VatScheduleReport> {
    const fromDate = query.fromDate;
    const toDate = query.toDate;
    const periodKind = query.periodKind || 'monthly';
    const periodCode = ramisPeriodCode(toDate, periodKind);

    await this.backfillMissingSaleVat(fromDate, toDate);

    const saleRows = await this.saleVatModel()
      .query()
      .whereBetween('invoice_date', [fromDate, toDate])
      .withGraphFetched('customer')
      .withGraphFetched('saleInvoice')
      .orderBy('invoice_date', 'ASC')
      .orderBy('id', 'ASC');

    const billRows = await this.billVatModel()
      .query()
      .whereBetween('bill_date', [fromDate, toDate])
      .withGraphFetched('vendor')
      .withGraphFetched('bill')
      .orderBy('bill_date', 'ASC')
      .orderBy('id', 'ASC');

    const creditNotes = await this.creditNoteModel()
      .query()
      .modify('published')
      .whereBetween('credit_note_date', [fromDate, toDate])
      .withGraphFetched('customer')
      .orderBy('credit_note_date', 'ASC')
      .orderBy('id', 'ASC');

    const appliedByCredit = await this.loadAppliedInvoices(
      creditNotes.map((note) => note.id),
    );

    const s01VatCustomers: VatScheduleLine[] = [];
    const s01InclusiveDetail: VatScheduleLine[] = [];

    saleRows.forEach((row) => {
      const customer = row.customer as any;
      const tin = String(customer?.tinNumber || customer?.tin_number || '');
      const name =
        customer?.displayName || customer?.display_name || '';
      const flags: string[] = [];
      if (!row.invoiceNo) {
        flags.push('Missing tax invoice no');
      }
      const line: VatScheduleLine = {
        serialNo: 0,
        invoiceDate: isoDate(row.invoiceDate),
        taxInvoiceNo: row.invoiceNo || '',
        tin,
        name,
        description: 'Taxable supply',
        valueOfSupply: money2(row.taxableAmount),
        vatAmount: money2(row.vatAmount),
        vatRatePercent: money2(row.vatRatePercent),
        flags,
      };
      if (row.isVatCustomer) {
        if (!tin) {
          flags.push('Missing TIN');
        }
        s01VatCustomers.push(line);
      } else {
        s01InclusiveDetail.push(line);
      }
    });

    this.numberLines(s01VatCustomers);
    this.numberLines(s01InclusiveDetail);

    const s01InclusiveRamis = this.buildInclusiveRamis(
      s01InclusiveDetail,
      toDate,
      periodCode,
    );
    const s01Ramis = [...s01VatCustomers, ...s01InclusiveRamis];
    this.numberLines(s01Ramis);

    const s02: VatScheduleS02Line[] = billRows.map((row, index) => {
      const vendor = row.vendor as any;
      const bill = row.bill as any;
      const tin = String(vendor?.tinNumber || vendor?.tin_number || '');
      const taxInvoiceNo = bill?.referenceNo || bill?.reference_no || '';
      const flags: string[] = [];
      if (!tin) {
        flags.push('Missing TIN');
      }
      if (!taxInvoiceNo) {
        flags.push('Missing tax invoice no');
      }
      return {
        serialNo: index + 1,
        invoiceDate: isoDate(row.billDate),
        taxInvoiceNo,
        tin,
        name: vendor?.displayName || vendor?.display_name || '',
        description: 'Local purchase',
        valueOfSupply: money2(row.taxableAmount),
        vatAmount: money2(row.vatAmount),
        vatRatePercent: money2(row.vatRatePercent),
        disallowedVatAmount: money2(
          bill?.disallowedVatAmount || bill?.disallowed_vat_amount || 0,
        ),
        flags,
      };
    });

    const issuedNotes: VatScheduleS04Line[] = creditNotes.map((note) => {
      const customer = (note as any).customer;
      const tin = String(customer?.tinNumber || customer?.tin_number || '');
      const applied = appliedByCredit.get(note.id);
      const invoiceNo =
        applied?.invoiceNo ||
        note.referenceNo ||
        '';
      const invoiceDate = applied?.invoiceDate || '';
      const flags: string[] = [];
      if (!tin) {
        flags.push('Missing TIN');
      }
      if (!invoiceNo) {
        flags.push('Missing original invoice no');
      }
      return {
        serialNo: 0,
        tin,
        invoiceDate,
        invoiceNo,
        noteKind: 'Credit',
        noteDate: isoDate(note.creditNoteDate),
        noteNo: note.creditNoteNumber || '',
        valueOfNote: money2(
          Number(note.subtotal || 0) - Number((note as any).discountAmount || 0),
        ),
        vatAmount: money2(note.taxAmountWithheld),
        issuedByMe: 'Y',
        flags,
      };
    });

    const supplierNotes = await this.supplierNoteLines(fromDate, toDate);
    const s04 = [...issuedNotes, ...supplierNotes];
    s04.forEach((line, index) => {
      line.serialNo = index + 1;
    });

    const summary = this.summarize(
      s01VatCustomers,
      s01InclusiveDetail,
      s01InclusiveRamis,
      s02,
      s04,
    );

    return {
      query: { fromDate, toDate, periodKind },
      meta: {
        organizationName,
        organizationTin: organizationTin || '',
        periodCode,
        sheetName: 'VAT Schedule',
      },
      summary,
      s01VatCustomers,
      s01InclusiveDetail,
      s01InclusiveRamis,
      s01Ramis,
      s02,
      s04,
    };
  }

  private async backfillMissingSaleVat(fromDate: string, toDate: string) {
    const existing = await this.saleVatModel()
      .query()
      .whereBetween('invoice_date', [fromDate, toDate])
      .select('saleInvoiceId');
    const have = new Set(existing.map((row) => Number(row.saleInvoiceId)));

    const delivered = await this.saleInvoiceModel()
      .query()
      .modify('delivered')
      .whereBetween('invoice_date', [fromDate, toDate])
      .select('id');

    for (const invoice of delivered) {
      if (!have.has(Number(invoice.id))) {
        await this.recordSaleVat.recordVatForInvoice(invoice.id);
      }
    }
  }

  private async supplierNoteLines(
    fromDate: string,
    toDate: string,
  ): Promise<VatScheduleS04Line[]> {
    const notes = await this.vendorCreditModel()
      .query()
      .modify('published')
      .whereBetween('vendor_credit_date', [fromDate, toDate])
      .withGraphFetched('vendor')
      .orderBy('vendor_credit_date', 'ASC')
      .orderBy('id', 'ASC');
    if (!notes.length) {
      return [];
    }

    const ids = notes.map((note) => note.id);
    const snapshots = await this.supplierVatModel()
      .query()
      .whereIn('vendor_credit_id', ids);
    const vatById = new Map(
      snapshots.map((row) => [Number(row.vendorCreditId), row]),
    );

    const appliedRows = await this.appliedBillModel()
      .query()
      .whereIn('vendor_credit_id', ids)
      .withGraphFetched('bill')
      .orderBy('id', 'ASC');
    const billByNote = new Map<number, { invoiceNo: string; invoiceDate: string }>();
    appliedRows.forEach((row) => {
      if (billByNote.has(row.vendorCreditId)) {
        return;
      }
      const bill = row.bill as any;
      billByNote.set(row.vendorCreditId, {
        invoiceNo: bill?.referenceNo || bill?.reference_no || bill?.billNumber || bill?.bill_number || '',
        invoiceDate: isoDate(bill?.billDate || bill?.bill_date),
      });
    });

    return notes.map((note) => {
      const vendor = (note as any).vendor;
      const snapshot = vatById.get(Number(note.id));
      const applied = billByNote.get(note.id);
      const tin = String(vendor?.tinNumber || vendor?.tin_number || '');
      const invoiceNo =
        applied?.invoiceNo ||
        snapshot?.originalBillNo ||
        note.referenceNo ||
        '';
      const flags: string[] = [];
      if (!tin) {
        flags.push('Missing TIN');
      }
      if (!invoiceNo) {
        flags.push('Missing original invoice no');
      }
      if (!snapshot) {
        flags.push('VAT not on this note');
      }
      const kind = (snapshot?.noteKind || note.noteKind) === 'debit' ? 'Debit' : 'Credit';
      const valueOfNote = snapshot
        ? money2(snapshot.taxableAmount)
        : money2(
            Number(note.subtotal || 0) - Number((note as any).discountAmount || 0),
          );
      return {
        serialNo: 0,
        tin,
        invoiceDate: applied?.invoiceDate || '',
        invoiceNo,
        noteKind: kind as 'Credit' | 'Debit',
        noteDate: isoDate(note.vendorCreditDate),
        noteNo: note.vendorCreditNumber || '',
        valueOfNote,
        vatAmount: snapshot ? money2(snapshot.vatAmount) : 0,
        issuedByMe: 'N' as const,
        flags,
      };
    });
  }

  private async loadAppliedInvoices(creditNoteIds: number[]) {
    const map = new Map<number, { invoiceNo: string; invoiceDate: string }>();
    if (!creditNoteIds.length) {
      return map;
    }
    const rows = await this.appliedInvoiceModel()
      .query()
      .whereIn('credit_note_id', creditNoteIds)
      .withGraphFetched('saleInvoice')
      .orderBy('id', 'ASC');
    rows.forEach((row) => {
      if (map.has(row.creditNoteId)) {
        return;
      }
      const invoice = row.saleInvoice as any;
      map.set(row.creditNoteId, {
        invoiceNo: invoice?.invoiceNo || invoice?.invoice_no || '',
        invoiceDate: isoDate(invoice?.invoiceDate || invoice?.invoice_date),
      });
    });
    return map;
  }

  private buildInclusiveRamis(
    detail: VatScheduleLine[],
    toDate: string,
    periodCode: string,
  ): VatScheduleLine[] {
    if (!detail.length) {
      return [];
    }
    const byRate = new Map<number, VatScheduleLine[]>();
    detail.forEach((line) => {
      const rate = line.vatRatePercent;
      const list = byRate.get(rate) || [];
      list.push(line);
      byRate.set(rate, list);
    });

    const numbers = detail.map((line) => line.taxInvoiceNo).filter(Boolean);
    const fromNo = numbers[0] || 'XXXX';
    const toNo = numbers[numbers.length - 1] || 'XXXX';

    return Array.from(byRate.entries()).map(([rate, lines]) => {
      const valueOfSupply = money2(
        lines.reduce((sum, line) => sum + line.valueOfSupply, 0),
      );
      const vatAmount = money2(
        lines.reduce((sum, line) => sum + line.vatAmount, 0),
      );
      return {
        serialNo: 0,
        invoiceDate: isoDate(toDate),
        taxInvoiceNo: `INCL01_${periodCode}`,
        tin: IRD_INCLUSIVE_TIN,
        name: `Total value of Inclusive Invoices Nos. from ${fromNo} to ${toNo}`,
        description: `Inclusive Invoices at ${rate}%`,
        valueOfSupply,
        vatAmount,
        vatRatePercent: rate,
        flags: [],
      };
    });
  }

  private numberLines(lines: VatScheduleLine[]) {
    lines.forEach((line, index) => {
      line.serialNo = index + 1;
    });
  }

  private summarize(
    vatCustomers: VatScheduleLine[],
    inclusiveDetail: VatScheduleLine[],
    inclusiveRamis: VatScheduleLine[],
    s02: VatScheduleS02Line[],
    s04: VatScheduleS04Line[],
  ): VatScheduleSummary {
    const vatCustomerSupplies = money2(
      vatCustomers.reduce((sum, line) => sum + line.valueOfSupply, 0),
    );
    const vatCustomerVat = money2(
      vatCustomers.reduce((sum, line) => sum + line.vatAmount, 0),
    );
    const inclusiveSupplies = money2(
      inclusiveRamis.reduce((sum, line) => sum + line.valueOfSupply, 0),
    );
    const inclusiveVat = money2(
      inclusiveRamis.reduce((sum, line) => sum + line.vatAmount, 0),
    );
    const inputVat = money2(s02.reduce((sum, line) => sum + line.vatAmount, 0));
    const disallowedVat = money2(
      s02.reduce((sum, line) => sum + line.disallowedVatAmount, 0),
    );
    const issuedCreditNoteVat = money2(
      s04
        .filter((line) => line.issuedByMe === 'Y')
        .reduce((sum, line) => sum + line.vatAmount, 0),
    );
    const supplierCreditNoteVat = money2(
      s04
        .filter(
          (line) => line.issuedByMe === 'N' && line.noteKind === 'Credit',
        )
        .reduce((sum, line) => sum + line.vatAmount, 0),
    );
    const supplierDebitNoteVat = money2(
      s04
        .filter((line) => line.issuedByMe === 'N' && line.noteKind === 'Debit')
        .reduce((sum, line) => sum + line.vatAmount, 0),
    );
    const outputVat = money2(vatCustomerVat + inclusiveVat);
    // output − notes you issued − (local input − disallowed − supplier credits + supplier debits)
    const claimableInput = money2(
      inputVat - disallowedVat - supplierCreditNoteVat + supplierDebitNoteVat,
    );
    return {
      vatCustomerSupplies,
      vatCustomerVat,
      inclusiveSupplies,
      inclusiveVat,
      outputVat,
      inputVat,
      disallowedVat,
      issuedCreditNoteVat,
      supplierCreditNoteVat,
      supplierDebitNoteVat,
      netPayable: money2(outputVat - issuedCreditNoteVat - claimableInput),
      s01VatCustomerCount: vatCustomers.length,
      s01InclusiveCount: inclusiveDetail.length,
      s02Count: s02.length,
      s04Count: s04.length,
    };
  }
}
