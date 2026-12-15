import { DiscountType } from '@/common/types/Discount';

const round2 = (v: number) => Math.round((v + Number.EPSILON) * 100) / 100;

export interface VendorCreditUsableInput {
  noteKind?: string | null;
  amount: number | string;
  discount?: number | string | null;
  discountType?: DiscountType | string | null;
  adjustment?: number | string | null;
  vatAmount?: number | string | null;
  refundedAmount?: number | string | null;
  invoicedAmount?: number | string | null;
}

/**
 * Net after header discount and adjustment, plus VAT.
 * Discount is taken off `amount`, the same way VendorCredit.total does it
 * (`subtotal` on the model is `amount`).
 */
export function computeVendorCreditGross(n: VendorCreditUsableInput): number {
  const amount = Number(n.amount) || 0;
  const discount = Number(n.discount) || 0;
  const discountAmount =
    n.discountType === DiscountType.Amount ? discount : amount * (discount / 100);
  return round2(
    amount - discountAmount + (Number(n.adjustment) || 0) + (Number(n.vatAmount) || 0),
  );
}

export function computeVendorCreditRemaining(n: VendorCreditUsableInput): number {
  if (n.noteKind === 'debit') return 0;
  const gross = computeVendorCreditGross(n);
  return Math.max(
    round2(gross - (Number(n.refundedAmount) || 0) - (Number(n.invoicedAmount) || 0)),
    0,
  );
}
