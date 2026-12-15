import { Module } from '@nestjs/common';
import { TenancyModule } from '../Tenancy/Tenancy.module';
import { ItemPriceLotsModule } from '../ItemPriceLots/ItemPriceLots.module';
import { RecordSaleInvoiceVatFromInvoiceService } from './RecordSaleInvoiceVatFromInvoice.service';
import { SaleInvoiceWriteVatRecordSubscriber } from './subscribers/SaleInvoiceWriteVatRecordSubscriber';

@Module({
  imports: [TenancyModule, ItemPriceLotsModule],
  providers: [
    RecordSaleInvoiceVatFromInvoiceService,
    SaleInvoiceWriteVatRecordSubscriber,
  ],
  exports: [RecordSaleInvoiceVatFromInvoiceService],
})
export class SaleInvoiceVatModule {}
