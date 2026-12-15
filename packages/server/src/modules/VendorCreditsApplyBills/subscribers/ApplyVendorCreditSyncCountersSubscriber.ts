import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { sumBy } from 'lodash';
import { events } from '@/common/events/events';
import {
  IVendorCreditApplyToBillDeletedPayload,
  IVendorCreditApplyToBillsCreatedPayload,
} from '../types/VendorCreditApplyBills.types';
import { ApplyVendorCreditSyncBillsService } from '../command/ApplyVendorCreditSyncBills.service';
import { ApplyVendorCreditSyncInvoicedService } from '../command/ApplyVendorCreditSyncInvoiced.service';

@Injectable()
export class ApplyVendorCreditSyncCountersSubscriber {
  constructor(
    private readonly syncBills: ApplyVendorCreditSyncBillsService,
    private readonly syncInvoiced: ApplyVendorCreditSyncInvoicedService,
  ) {}

  @OnEvent(events.vendorCredit.onApplyToInvoicesCreated)
  async onCreated({
    vendorCredit,
    vendorCreditAppliedBills,
    trx,
  }: IVendorCreditApplyToBillsCreatedPayload) {
    await this.syncBills.incrementBillsCreditedAmount(
      vendorCreditAppliedBills,
      trx,
    );
    await this.syncInvoiced.incrementVendorCreditInvoicedAmount(
      vendorCredit.id,
      sumBy(vendorCreditAppliedBills, 'amount'),
      trx,
    );
  }

  @OnEvent(events.vendorCredit.onApplyToInvoicesDeleted)
  async onDeleted({
    oldCreditAppliedToBill,
    trx,
  }: IVendorCreditApplyToBillDeletedPayload) {
    await this.syncBills.decrementBillCreditedAmount(oldCreditAppliedToBill, trx);
    await this.syncInvoiced.decrementVendorCreditInvoicedAmount(
      oldCreditAppliedToBill.vendorCreditId,
      oldCreditAppliedToBill.amount,
      trx,
    );
  }
}
