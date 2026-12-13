import { DiscountType } from '@/common/types/Discount';
import { computeItemPriceLotUnitCosts } from '@/modules/ItemPriceLots/ComputeItemPriceLotCost';

const round2 = (value: number) =>
  Math.round((value + Number.EPSILON) * 100) / 100;

export interface VendorCreditVatAmounts {
  taxableAmount: number;
  vatAmount: number;
  vatRatePercent: number;
}

/**
 * VAT on a supplier note, using the same exclusive-rate and header-discount
 * math as an opened bill (`computeItemPriceLotUnitCosts`). The stored amount
 * is always positive; a debit note flips the journal, it does not store a
 * negative VAT figure.
 */
export function computeVendorCreditVat(
  note: {
    discount?: number | null;
    discountType?: DiscountType | string | null;
    entries?: Array<{
      quantity?: number | null;
      rate?: number | null;
      discount?: number | null;
      discountType?: DiscountType | string | null;
    }>;
  },
  vatRatePercent: number,
): VendorCreditVatAmounts {
  const entries = note.entries || [];
  if (!entries.length) {
    return {
      taxableAmount: 0,
      vatAmount: 0,
      vatRatePercent: Number(vatRatePercent) || 0,
    };
  }

  const lotCosts = computeItemPriceLotUnitCosts(
    {
      discount: note.discount,
      discountType: (note.discountType as DiscountType) || DiscountType.Amount,
      entries: entries.map((entry) => ({
        quantity: Number(entry.quantity) || 0,
        rate: Number(entry.rate) || 0,
        discount: entry.discount,
        discountType: (entry.discountType as DiscountType) || null,
      })),
    },
    vatRatePercent,
  );

  let taxableAmount = 0;
  let vatAmount = 0;

  entries.forEach((entry, index) => {
    const { listPriceExclVat, discountPercent, unitCostNet } = lotCosts[index];
    const netExVatPerUnit = listPriceExclVat * (1 - discountPercent / 100);
    const quantity = Number(entry.quantity) || 0;
    const lineNetTotal = quantity * netExVatPerUnit;
    const lineGrossTotal = quantity * unitCostNet;
    taxableAmount += lineNetTotal;
    vatAmount += lineGrossTotal - lineNetTotal;
  });

  return {
    taxableAmount: round2(taxableAmount),
    vatAmount: round2(vatAmount),
    vatRatePercent: Number(vatRatePercent) || 0,
  };
}
