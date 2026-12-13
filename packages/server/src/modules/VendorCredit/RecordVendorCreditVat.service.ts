import { Inject, Injectable } from '@nestjs/common';
import { Knex } from 'knex';
import { SETTINGS_PROVIDER } from '@/modules/Settings/Settings.types';
import { SettingsStore } from '@/modules/Settings/SettingsStore';
import { TenantModelProxy } from '@/modules/System/models/TenantBaseModel';
import { Bill } from '@/modules/Bills/models/Bill';
import { VendorCreditAppliedBill } from '@/modules/VendorCreditsApplyBills/models/VendorCreditAppliedBill';
import { computeVendorCreditVat } from './ComputeVendorCreditVat';
import { VendorCredit } from './models/VendorCredit';
import { VendorCreditVatRecord } from './models/VendorCreditVatRecord.model';

const DEFAULT_VAT_RATE_PERCENT_FALLBACK = 18;

@Injectable()
export class RecordVendorCreditVatService {
  constructor(
    @Inject(VendorCredit.name)
    private readonly vendorCreditModel: TenantModelProxy<typeof VendorCredit>,

    @Inject(VendorCreditVatRecord.name)
    private readonly vatRecordModel: TenantModelProxy<
      typeof VendorCreditVatRecord
    >,

    @Inject(VendorCreditAppliedBill.name)
    private readonly appliedBillModel: TenantModelProxy<
      typeof VendorCreditAppliedBill
    >,

    @Inject(SETTINGS_PROVIDER)
    private readonly settingsStore: () => SettingsStore,
  ) {}

  private async getDefaultVatRatePercent(): Promise<number> {
    const settings = await this.settingsStore();
    const value = settings.get(
      { group: 'astrans_ops', key: 'default_vat_rate_percent' },
      DEFAULT_VAT_RATE_PERCENT_FALLBACK,
    );
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : DEFAULT_VAT_RATE_PERCENT_FALLBACK;
  }

  /**
   * Original bill number: the applied bill's reference (supplier tax
   * invoice), else that bill's number, else the note's own reference.
   */
  public async originalBillNo(
    vendorCredit: VendorCredit,
    trx?: Knex.Transaction,
  ): Promise<string | null> {
    const applied = await this.appliedBillModel()
      .query(trx)
      .where('vendorCreditId', vendorCredit.id)
      .orderBy('id', 'ASC')
      .withGraphFetched('bill')
      .first();
    const bill = applied?.bill as Bill | undefined;
    const fromBill = bill?.referenceNo || bill?.billNumber || '';
    const fromNote = vendorCredit.referenceNo || '';
    return fromBill || fromNote || null;
  }

  public async recordVatForVendorCredit(
    vendorCreditId: number,
    trx?: Knex.Transaction,
  ): Promise<void> {
    const vendorCredit = await this.vendorCreditModel()
      .query(trx)
      .findById(vendorCreditId)
      .withGraphFetched('entries');

    if (!vendorCredit || !vendorCredit.openedAt) {
      return;
    }

    const rate = await this.getDefaultVatRatePercent();
    const amounts = computeVendorCreditVat(vendorCredit, rate);
    const originalBillNo = await this.originalBillNo(vendorCredit, trx);
    const noteKind = vendorCredit.noteKind === 'debit' ? 'debit' : 'credit';

    const record = {
      vendorCreditId: vendorCredit.id,
      vendorCreditNumber: vendorCredit.vendorCreditNumber ?? null,
      vendorCreditDate: vendorCredit.vendorCreditDate,
      vendorId: vendorCredit.vendorId,
      noteKind,
      originalBillNo,
      vatRatePercent: amounts.vatRatePercent,
      taxableAmount: amounts.taxableAmount,
      vatAmount: amounts.vatAmount,
    } as Partial<VendorCreditVatRecord>;

    const existing = await this.vatRecordModel()
      .query(trx)
      .where('vendorCreditId', vendorCreditId)
      .first();

    if (existing) {
      await this.vatRecordModel()
        .query(trx)
        .where('id', existing.id)
        .patch(record);
    } else {
      await this.vatRecordModel().query(trx).insert(record);
    }
  }

  public async revertVatForVendorCredit(
    vendorCreditId: number,
    trx?: Knex.Transaction,
  ): Promise<void> {
    await this.vatRecordModel()
      .query(trx)
      .where('vendorCreditId', vendorCreditId)
      .delete();
  }
}
