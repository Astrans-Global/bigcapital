import { Inject, Injectable } from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import { TenantModelProxy } from '@/modules/System/models/TenantBaseModel';
import { PaymentReceived } from '@/modules/PaymentReceived/models/PaymentReceived';
import { PdCheque } from '@/modules/PdCheques/models/PdCheque.model';
import { PAYMENT_METHODS } from '@/modules/PaymentReceived/payment-methods';
import { PD_CHEQUE_STATUS } from '@/modules/PdCheques/constants';
import { RdSettingsService } from './RdSettings.service';
import { dateOnly, inMonth, monthBounds, round2 } from './RdReports.util';

interface MoneyHit {
  bankId: number;
  areaId: number | null;
  customerName: string;
  amount: number;
  reference: string;
}

@Injectable()
export class RdCollectionService {
  constructor(
    @Inject(PaymentReceived.name)
    private readonly paymentModel: TenantModelProxy<typeof PaymentReceived>,
    @Inject(PdCheque.name)
    private readonly chequeModel: TenantModelProxy<typeof PdCheque>,
    private readonly settings: RdSettingsService,
  ) {}

  public async report(month: string) {
    const bounds = monthBounds(month);
    const banks = await this.settings.banks();
    const { areas } = await this.settings.areas();
    const bankIds = new Set(banks.map((bank) => bank.id));
    const hits = await this.collect(bounds.from, bounds.to, bankIds);

    const byBank = new Map<number, Map<number, number>>();
    const noArea: Array<{ customerName: string; amount: number; bankName: string; reference: string }> = [];
    hits.allocated.forEach((hit) => {
      if (!hit.areaId) {
        noArea.push({
          customerName: hit.customerName || 'Customer',
          amount: round2(hit.amount),
          bankName: this.bankLabel(banks, hit.bankId),
          reference: hit.reference,
        });
        return;
      }
      const row = byBank.get(hit.bankId) || new Map<number, number>();
      row.set(hit.areaId, round2((row.get(hit.areaId) || 0) + hit.amount));
      byBank.set(hit.bankId, row);
    });

    const bankRows = banks
      .filter((bank) => byBank.has(bank.id))
      .map((bank) => {
        const amounts = byBank.get(bank.id) || new Map<number, number>();
        const byArea = areas.map((area) => ({
          areaId: area.id,
          amount: round2(amounts.get(area.id) || 0),
        }));
        return {
          accountId: bank.id,
          name: bank.shortName || bank.name,
          byArea,
          total: round2(byArea.reduce((sum, cell) => sum + cell.amount, 0)),
        };
      });

    const areaTotals = areas.map((area) => ({
      areaId: area.id,
      name: area.name,
      total: round2(
        bankRows.reduce(
          (sum, bank) =>
            sum + (bank.byArea.find((cell) => cell.areaId === area.id)?.amount || 0),
          0,
        ),
      ),
    }));

    return {
      month,
      monthLabel: bounds.label,
      areas: areas.map((area) => ({ id: area.id, name: area.name })),
      banks: banks.map((bank) => ({
        id: bank.id,
        name: bank.name,
        shortName: bank.shortName,
      })),
      rows: bankRows,
      areaTotals,
      grandTotal: round2(areaTotals.reduce((sum, area) => sum + area.total, 0)),
      noArea,
      unallocated: hits.unallocated.map((row) => ({
        reference: row.reference,
        amount: round2(row.amount),
        bankName: this.bankLabel(banks, row.bankId),
      })),
      note:
        'Area is the customer’s area today. If you move a customer to another area, an older month changes with them. Cash still in hand and cheques that are not realized are left out.',
    };
  }

  public async xlsx(month: string): Promise<Buffer> {
    const report = await this.report(month);
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Collection');
    sheet.getCell(1, 1).value = 'RD Collection';
    sheet.getCell(2, 1).value = report.monthLabel;
    sheet.getCell(4, 1).value = 'Bank';
    report.areas.forEach((area, index) => {
      sheet.getCell(4, index + 2).value = area.name;
    });
    const totalCol = report.areas.length + 2;
    sheet.getCell(4, totalCol).value = 'Total';

    report.rows.forEach((row, index) => {
      const excelRow = 5 + index;
      sheet.getCell(excelRow, 1).value = row.name;
      row.byArea.forEach((cell, cellIndex) => {
        const target = sheet.getCell(excelRow, cellIndex + 2);
        target.value = cell.amount;
        target.numFmt = '#,##0.00';
      });
      const total = sheet.getCell(excelRow, totalCol);
      total.value = row.total;
      total.numFmt = '#,##0.00';
    });

    const totalRow = 5 + report.rows.length;
    sheet.getCell(totalRow, 1).value = 'Total';
    report.areaTotals.forEach((area, index) => {
      const cell = sheet.getCell(totalRow, index + 2);
      cell.value = area.total;
      cell.numFmt = '#,##0.00';
    });
    const grand = sheet.getCell(totalRow, totalCol);
    grand.value = report.grandTotal;
    grand.numFmt = '#,##0.00';
    sheet.getColumn(1).width = 28;
    report.areas.forEach((_, index) => {
      sheet.getColumn(index + 2).width = 18;
    });
    sheet.getColumn(totalCol).width = 16;

    if (!report.rows.length) {
      sheet.getCell(6, 1).value = 'No bank collections in this month.';
    }

    return Buffer.from(await workbook.xlsx.writeBuffer());
  }

  private bankLabel(
    banks: Array<{ id: number; name: string; shortName: string }>,
    bankId: number,
  ) {
    const bank = banks.find((row) => row.id === bankId);
    return bank?.shortName || bank?.name || 'Bank';
  }

  private async collect(from: string, to: string, bankIds: Set<number>) {
    const payments = await this.paymentModel()
      .query()
      .withGraphFetched('entries.invoice.customer')
      .where((builder) => {
        builder
          .whereBetween('paymentDate', [from, to])
          .orWhereRaw('DATE(deposited_at) between ? and ?', [from, to]);
      });

    const cheques = await this.chequeModel()
      .query()
      .withGraphFetched('entries.invoice.customer')
      .where('status', PD_CHEQUE_STATUS.REALIZED)
      .whereBetween('realizedAt', [from, to]);

    const allocated: MoneyHit[] = [];
    const unallocated: Array<{ bankId: number; amount: number; reference: string }> = [];

    payments.forEach((payment) => {
      const hit = this.paymentBank(payment, bankIds);
      if (!hit || !inMonth(hit.date, from, to)) return;
      const rate = Number(payment.exchangeRate) || 1;
      const entries = payment.entries || [];
      let applied = 0;
      entries.forEach((entry) => {
        if (!entry.invoiceId) return;
        const amount = (Number(entry.paymentAmount) || 0) * rate;
        applied += amount;
        allocated.push({
          bankId: hit.bankId,
          areaId: entry.invoice?.customer?.areaId || null,
          customerName: entry.invoice?.customer?.displayName || '',
          amount,
          reference: payment.paymentReceiveNo || payment.referenceNo || '',
        });
      });
      const leftover = (Number(payment.amount) || 0) * rate - applied;
      if (leftover > 0.009) {
        unallocated.push({
          bankId: hit.bankId,
          amount: leftover,
          reference: payment.paymentReceiveNo || payment.referenceNo || 'Receipt',
        });
      }
    });

    cheques.forEach((cheque) => {
      if (!cheque.realizedBankId || !bankIds.has(cheque.realizedBankId)) return;
      if (!inMonth(cheque.realizedAt, from, to)) return;
      const rate = Number(cheque.exchangeRate) || 1;
      const entries = cheque.entries || [];
      let applied = 0;
      entries.forEach((entry) => {
        if (!entry.invoiceId) return;
        const amount = (Number(entry.paymentAmount) || 0) * rate;
        applied += amount;
        allocated.push({
          bankId: cheque.realizedBankId,
          areaId: entry.invoice?.customer?.areaId || null,
          customerName: entry.invoice?.customer?.displayName || '',
          amount,
          reference: cheque.documentNo || cheque.chequeNo || '',
        });
      });
      const leftover = (Number(cheque.amount) || 0) * rate - applied;
      if (leftover > 0.009) {
        unallocated.push({
          bankId: cheque.realizedBankId,
          amount: leftover,
          reference: cheque.documentNo || cheque.chequeNo || 'Cheque',
        });
      }
    });

    return { allocated, unallocated };
  }

  private paymentBank(
    payment: PaymentReceived,
    bankIds: Set<number>,
  ): { bankId: number; date: string } | null {
    const method = payment.paymentMethod;
    if (method === PAYMENT_METHODS.PD_CHEQUE) return null;
    const deposited = dateOnly(payment.depositedAt);
    if (method === PAYMENT_METHODS.CASH) {
      if (!deposited || !payment.depositedBankId || !bankIds.has(payment.depositedBankId)) {
        return null;
      }
      return { bankId: payment.depositedBankId, date: deposited };
    }
    if (
      method === PAYMENT_METHODS.BANK_TRANSFER ||
      method === PAYMENT_METHODS.BANK_DEPOSIT
    ) {
      if (!payment.depositAccountId || !bankIds.has(payment.depositAccountId)) {
        return null;
      }
      return {
        bankId: payment.depositAccountId,
        date: dateOnly(payment.paymentDate) || '',
      };
    }
    if (deposited && payment.depositedBankId && bankIds.has(payment.depositedBankId)) {
      return { bankId: payment.depositedBankId, date: deposited };
    }
    if (
      !deposited &&
      payment.depositAccountId &&
      bankIds.has(payment.depositAccountId)
    ) {
      return {
        bankId: payment.depositAccountId,
        date: dateOnly(payment.paymentDate) || '',
      };
    }
    return null;
  }
}
