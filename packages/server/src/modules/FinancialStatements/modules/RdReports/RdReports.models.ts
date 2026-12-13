import { BaseModel } from '@/models/Model';

export class RdItemTemplateMap extends BaseModel {
  itemId!: number;
  templateRowKey!: string | null;
  skipped!: boolean;

  static get tableName() {
    return 'rd_item_template_maps';
  }

  get timestamps() {
    return ['createdAt', 'updatedAt'];
  }
}

export class RdAreaSetting extends BaseModel {
  areaId!: number;
  salesPersonName!: string | null;
  distributorName!: string | null;
  blockTitle!: string | null;

  static get tableName() {
    return 'rd_area_settings';
  }

  get timestamps() {
    return ['createdAt', 'updatedAt'];
  }
}

export class RdPrimaryGrnPick extends BaseModel {
  billId!: number;
  areaId!: number;

  static get tableName() {
    return 'rd_primary_grn_picks';
  }

  get timestamps() {
    return ['createdAt', 'updatedAt'];
  }
}

export class RdBankLabel extends BaseModel {
  accountId!: number;
  shortName!: string | null;

  static get tableName() {
    return 'rd_bank_labels';
  }

  get timestamps() {
    return ['createdAt', 'updatedAt'];
  }
}

export class RdSubcategoryBucket extends BaseModel {
  subcategoryId!: number;
  bucket!: string;

  static get tableName() {
    return 'rd_subcategory_buckets';
  }

  get timestamps() {
    return ['createdAt', 'updatedAt'];
  }
}

export class RdReportTemplate extends BaseModel {
  kind!: string;
  filename!: string;
  content!: string;

  static get tableName() {
    return 'rd_report_templates';
  }

  get timestamps() {
    return ['createdAt', 'updatedAt'];
  }
}
