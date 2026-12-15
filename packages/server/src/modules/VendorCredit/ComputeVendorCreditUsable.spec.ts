import { DiscountType } from '@/common/types/Discount';
import { ServiceError } from '@/modules/Items/ServiceError';
import { CreateRefundVendorCredit } from '@/modules/VendorCreditsRefund/commands/CreateRefundVendorCredit.service';
import { ERRORS as REFUND_ERRORS } from '@/modules/VendorCreditsRefund/constants';
import { VendorCreditDTOTransformService } from './commands/VendorCreditDTOTransform.service';
import { VendorCreditGL } from './commands/VendorCreditGL';
import { VendorCredit } from './models/VendorCredit';
import {
  computeVendorCreditGross,
  computeVendorCreditRemaining,
} from './ComputeVendorCreditUsable';
import { ERRORS } from './constants';

describe('computeVendorCreditUsable', () => {
  it('adds VAT to the net amount', () => {
    const note = { amount: 10000, vatAmount: 1800 };
    expect(computeVendorCreditGross(note)).toBe(11800);
    expect(computeVendorCreditRemaining(note)).toBe(11800);
  });

  it('stays at the net amount when VAT is zero', () => {
    expect(computeVendorCreditGross({ amount: 10000, vatAmount: 0 })).toBe(10000);
  });

  it('is used up when refunded VAT and invoiced net cover the gross', () => {
    expect(
      computeVendorCreditRemaining({
        amount: 10000,
        vatAmount: 1800,
        refundedAmount: 1800,
        invoicedAmount: 10000,
      }),
    ).toBe(0);
  });

  it('leaves the VAT when only the net has been applied', () => {
    expect(
      computeVendorCreditRemaining({
        amount: 10000,
        vatAmount: 1800,
        refundedAmount: 0,
        invoicedAmount: 10000,
      }),
    ).toBe(1800);
  });

  it('takes a percentage discount off the amount and adds the adjustment and VAT', () => {
    expect(
      computeVendorCreditGross({
        amount: 10000,
        discount: 10,
        discountType: DiscountType.Percentage,
        adjustment: 100,
        vatAmount: 1800,
      }),
    ).toBe(10900);
  });

  it('offers no usable credit on a debit note', () => {
    expect(
      computeVendorCreditRemaining({
        noteKind: 'debit',
        amount: 10000,
        vatAmount: 1800,
      }),
    ).toBe(0);
  });

  it('does not go below zero when more has been used than the gross', () => {
    expect(
      computeVendorCreditRemaining({
        amount: 10000,
        vatAmount: 1800,
        invoicedAmount: 20000,
      }),
    ).toBe(0);
  });
});

describe('supplier debit note stops', () => {
  it('rejects a refund of a debit note', async () => {
    const vendorCreditModel = () => ({
      query: () => ({
        findById: () => ({
          withGraphFetched: () => ({
            throwIfNotFound: async () => ({ noteKind: 'debit' }),
          }),
        }),
      }),
    });
    const service = new CreateRefundVendorCredit(
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
      vendorCreditModel as any,
    );
    await expect(service.createRefund(1, {} as any)).rejects.toMatchObject({
      errorType: REFUND_ERRORS.VENDOR_DEBIT_NOTE_NOT_REFUNDED,
    });
  });

  function transform(filterInventoryEntries: jest.Mock) {
    return new VendorCreditDTOTransformService(
      { filterInventoryEntries } as any,
      {} as any,
      {} as any,
      {} as any,
    );
  }

  it('rejects a debit note that includes a stock item', async () => {
    const service = transform(
      jest.fn(async (entries) => entries.filter((e) => e.itemId === 9)),
    );
    await expect(
      service.validateDebitNoteHasNoInventoryItems({
        noteKind: 'debit',
        entries: [{ itemId: 9 }, { itemId: 2 }],
      } as any),
    ).rejects.toBeInstanceOf(ServiceError);
    await expect(
      service.validateDebitNoteHasNoInventoryItems({
        noteKind: 'debit',
        entries: [{ itemId: 9 }],
      } as any),
    ).rejects.toMatchObject({
      errorType: ERRORS.VENDOR_DEBIT_NOTE_INVENTORY_ITEMS_NOT_ALLOWED,
    });
  });

  it('allows a debit note of service items and a credit note of stock items', async () => {
    const service = transform(jest.fn(async () => []));
    await expect(
      service.validateDebitNoteHasNoInventoryItems({
        noteKind: 'debit',
        entries: [{ itemId: 2 }],
      } as any),
    ).resolves.toBeUndefined();

    const inventory = jest.fn(async (entries) => entries);
    const credit = transform(inventory);
    await expect(
      credit.validateDebitNoteHasNoInventoryItems({
        noteKind: 'credit',
        entries: [{ itemId: 9 }],
      } as any),
    ).resolves.toBeUndefined();
    expect(inventory).not.toHaveBeenCalled();
  });
});

describe('VendorCreditGL credit note', () => {
  it('debits accounts payable for the items plus VAT', () => {
    const note = Object.assign(Object.create(VendorCredit.prototype), {
      id: 1,
      amount: 10000,
      discount: 0,
      discountType: DiscountType.Percentage,
      adjustment: 0,
      exchangeRate: 1,
      noteKind: 'credit',
      currencyCode: 'LKR',
      vendorCreditDate: '2026-01-01',
      vendorCreditNumber: 'VC-1',
      referenceNo: '',
      branchId: 1,
      vendorId: 4,
      entries: [
        {
          totalExcludingTax: 10000,
          itemId: 3,
          item: { type: 'inventory', inventoryAccountId: 20 },
        },
      ],
    });
    const entries = new VendorCreditGL(note)
      .setAPAccountId(10)
      .setPurchaseDiscountAccountId(11)
      .setOtherExpensesAccountId(12)
      .setVat(1800, 30)
      .getVendorCreditGLEntries();
    const debit = entries.reduce((sum, entry) => sum + (Number(entry.debit) || 0), 0);
    const credit = entries.reduce(
      (sum, entry) => sum + (Number(entry.credit) || 0),
      0,
    );
    expect(debit).toBe(11800);
    expect(credit).toBe(11800);
    expect(entries.find((entry) => entry.accountId === 10)?.debit).toBe(11800);
  });
});
