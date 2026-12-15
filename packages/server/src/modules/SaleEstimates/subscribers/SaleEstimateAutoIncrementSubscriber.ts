import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { events } from '@/common/events/events';
import { ISaleEstimateCreatedPayload } from '../types/SaleEstimates.types';

/**
 * The estimate number is taken inside `CreateSaleEstimate`'s transaction.
 * This listener used to bump the counter a second time, which skipped a
 * number on every save.
 */
@Injectable()
export class SaleEstimateAutoIncrementSubscriber {
  @OnEvent(events.saleEstimate.onCreated)
  private async handleEstimateNextNumberIncrement(
    _payload: ISaleEstimateCreatedPayload,
  ) {
    return;
  }
}
