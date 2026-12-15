import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { events } from '@/common/events/events';
import { RefundSyncCreditRefundedAmount } from '../commands/RefundSyncCreditRefundedAmount.service';
import {
  IRefundVendorCreditCreatedPayload,
  IRefundVendorCreditDeletedPayload,
} from '../types/VendorCreditRefund.types';

@Injectable()
export class RefundSyncRefundedAmountSubscriber {
  constructor(private readonly sync: RefundSyncCreditRefundedAmount) {}

  @OnEvent(events.vendorCredit.onRefundCreated)
  async onCreated({
    refundVendorCredit,
    trx,
  }: IRefundVendorCreditCreatedPayload) {
    await this.sync.incrementCreditRefundedAmount(
      refundVendorCredit.vendorCreditId,
      refundVendorCredit.amount,
      trx,
    );
  }

  @OnEvent(events.vendorCredit.onRefundDeleted)
  async onDeleted({ oldRefundCredit, trx }: IRefundVendorCreditDeletedPayload) {
    await this.sync.decrementCreditNoteRefundAmount(
      oldRefundCredit.vendorCreditId,
      oldRefundCredit.amount,
      trx,
    );
  }
}
