import { Model } from 'objection';
import { BaseModel } from '@/models/Model';

/**
 * One row per opened supplier credit or debit note. Notes opened before
 * this table existed have no row; the VAT Schedule flags them.
 */
export class VendorCreditVatRecord extends BaseModel {
  vendorCreditId!: number;
  vendorCreditNumber!: string | null;
  vendorCreditDate!: Date | string;
  vendorId!: number;
  noteKind!: string;
  originalBillNo!: string | null;
  vatRatePercent!: number;
  taxableAmount!: number;
  vatAmount!: number;
  createdAt!: Date;
  updatedAt!: Date | null;

  vendor?: any;
  vendorCredit?: any;

  static get tableName() {
    return 'vendor_credit_vat_records';
  }

  get timestamps() {
    return ['createdAt', 'updatedAt'];
  }

  static get relationMappings() {
    const { VendorCredit } = require('./VendorCredit');
    const { Vendor } = require('../../Vendors/models/Vendor');

    return {
      vendorCredit: {
        relation: Model.BelongsToOneRelation,
        modelClass: VendorCredit,
        join: {
          from: 'vendor_credit_vat_records.vendorCreditId',
          to: 'vendor_credits.id',
        },
      },
      vendor: {
        relation: Model.BelongsToOneRelation,
        modelClass: Vendor,
        join: {
          from: 'vendor_credit_vat_records.vendorId',
          to: 'contacts.id',
        },
      },
    };
  }
}
