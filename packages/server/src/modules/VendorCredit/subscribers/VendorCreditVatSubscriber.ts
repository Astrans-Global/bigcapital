import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { events } from '@/common/events/events';
import { RecordVendorCreditVatService } from '../RecordVendorCreditVat.service';
import {
  IVendorCreditCreatedPayload,
  IVendorCreditDeletedPayload,
  IVendorCreditEditedPayload,
  IVendorCreditOpenedPayload,
} from '../types/VendorCredit.types';

@Injectable()
export class VendorCreditVatSubscriber {
  constructor(private readonly recordVat: RecordVendorCreditVatService) {}

  @OnEvent(events.vendorCredit.onCreated)
  @OnEvent(events.vendorCredit.onOpened)
  public async recordOnOpen({
    vendorCredit,
    trx,
  }: IVendorCreditCreatedPayload | IVendorCreditOpenedPayload) {
    if (!vendorCredit?.openedAt) {
      return;
    }
    await this.recordVat.recordVatForVendorCredit(vendorCredit.id, trx);
  }

  @OnEvent(events.vendorCredit.onEdited)
  public async recordOnEdit({
    vendorCredit,
    trx,
  }: IVendorCreditEditedPayload) {
    if (!vendorCredit?.openedAt) {
      await this.recordVat.revertVatForVendorCredit(vendorCredit.id, trx);
      return;
    }
    await this.recordVat.recordVatForVendorCredit(vendorCredit.id, trx);
  }

  @OnEvent(events.vendorCredit.onDeleted)
  public async revertOnDelete({
    vendorCreditId,
    trx,
  }: IVendorCreditDeletedPayload) {
    await this.recordVat.revertVatForVendorCredit(vendorCreditId, trx);
  }
}
