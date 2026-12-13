import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { TenantModelProxy } from '@/modules/System/models/TenantBaseModel';
import { CustomerArea } from '@/modules/CustomerAreas/models/CustomerArea.model';
import { Account } from '@/modules/Accounts/models/Account.model';
import { ItemSubcategory } from '@/modules/ItemSubcategories/models/ItemSubcategory.model';
import { FinancialSheetMeta } from '../../common/FinancialSheetMeta';
import {
  RdAreaSetting,
  RdBankLabel,
  RdItemTemplateMap,
  RdPrimaryGrnPick,
  RdReportTemplate,
  RdSubcategoryBucket,
} from './RdReports.models';
import { RD_BUCKETS, bucketFromLabel } from './RdReports.util';
import {
  OutletTemplate,
  parseBreakdownTemplate,
  parseOutletTemplate,
  workbookFromBuffer,
} from './RdTemplate';
import * as ExcelJS from 'exceljs';

const SHIPPED = {
  outlet: 'outlet-wise-rd.xlsx',
  breakdown: 'rd-sales-breakdown.xlsx',
} as const;

export type TemplateKind = keyof typeof SHIPPED;

@Injectable()
export class RdSettingsService {
  constructor(
    @Inject(RdItemTemplateMap.name)
    private readonly mapModel: TenantModelProxy<typeof RdItemTemplateMap>,
    @Inject(RdAreaSetting.name)
    private readonly areaSettingModel: TenantModelProxy<typeof RdAreaSetting>,
    @Inject(RdPrimaryGrnPick.name)
    private readonly pickModel: TenantModelProxy<typeof RdPrimaryGrnPick>,
    @Inject(RdBankLabel.name)
    private readonly bankLabelModel: TenantModelProxy<typeof RdBankLabel>,
    @Inject(RdSubcategoryBucket.name)
    private readonly bucketModel: TenantModelProxy<typeof RdSubcategoryBucket>,
    @Inject(RdReportTemplate.name)
    private readonly templateModel: TenantModelProxy<typeof RdReportTemplate>,
    @Inject(CustomerArea.name)
    private readonly areaModel: TenantModelProxy<typeof CustomerArea>,
    @Inject(Account.name)
    private readonly accountModel: TenantModelProxy<typeof Account>,
    @Inject(ItemSubcategory.name)
    private readonly subcategoryModel: TenantModelProxy<typeof ItemSubcategory>,
    private readonly sheetMeta: FinancialSheetMeta,
  ) {}

  public async maps() {
    return this.mapModel().query();
  }

  public async areaSettings() {
    return this.areaSettingModel().query();
  }

  public async picks() {
    return this.pickModel().query();
  }

  public async bankLabels() {
    return this.bankLabelModel().query();
  }

  public async buckets() {
    return this.bucketModel().query();
  }

  public async areas() {
    const [areas, settings, meta] = await Promise.all([
      this.areaModel().query().orderBy('name', 'asc'),
      this.areaSettings(),
      this.sheetMeta.meta(),
    ]);
    const byArea = new Map(settings.map((row) => [row.areaId, row]));
    return {
      organizationName: meta.organizationName || '',
      areas: areas.map((area) => {
        const setting = byArea.get(area.id);
        return {
          id: area.id,
          name: area.name,
          salesPersonName: setting?.salesPersonName || '',
          distributorName: setting?.distributorName || '',
          blockTitle: setting?.blockTitle || '',
        };
      }),
    };
  }

  public async banks() {
    const [accounts, labels] = await Promise.all([
      this.accountModel()
        .query()
        .where('accountType', 'bank')
        .orderBy('name', 'asc'),
      this.bankLabels(),
    ]);
    const byAccount = new Map(labels.map((row) => [row.accountId, row]));
    return accounts.map((account) => ({
      id: account.id,
      name: account.name,
      shortName: byAccount.get(account.id)?.shortName || '',
    }));
  }

  public async subcategories() {
    const [rows, saved] = await Promise.all([
      this.subcategoryModel().query().orderBy('name', 'asc'),
      this.buckets(),
    ]);
    const byId = new Map(saved.map((row) => [row.subcategoryId, row.bucket]));
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      bucket: byId.get(row.id) || bucketFromLabel(row.name) || '',
      savedBucket: byId.get(row.id) || '',
    }));
  }

  public async saveMaps(
    maps: Array<{ itemId: number; templateRowKey?: string | null; skipped: boolean }>,
  ) {
    for (const map of maps) {
      await this.mapModel().query().delete().where('itemId', map.itemId);
      if (!map.skipped && !map.templateRowKey) continue;
      await this.mapModel().query().insert({
        itemId: map.itemId,
        templateRowKey: map.skipped ? null : map.templateRowKey || null,
        skipped: map.skipped,
      });
    }
    return { ok: true };
  }

  public async saveAreas(
    areas: Array<{
      areaId: number;
      salesPersonName?: string | null;
      distributorName?: string | null;
      blockTitle?: string | null;
    }>,
  ) {
    for (const area of areas) {
      const patch = {
        salesPersonName: area.salesPersonName || null,
        distributorName: area.distributorName || null,
        blockTitle: area.blockTitle || null,
      };
      const existing = await this.areaSettingModel()
        .query()
        .findOne({ areaId: area.areaId });
      if (existing) {
        await this.areaSettingModel()
          .query()
          .patch(patch)
          .where('areaId', area.areaId);
      } else {
        await this.areaSettingModel().query().insert({
          areaId: area.areaId,
          ...patch,
        });
      }
    }
    return { ok: true };
  }

  public async saveBanks(
    labels: Array<{ accountId: number; shortName?: string | null }>,
  ) {
    for (const label of labels) {
      const shortName = (label.shortName || '').trim() || null;
      await this.bankLabelModel().query().delete().where('accountId', label.accountId);
      if (!shortName) continue;
      await this.bankLabelModel().query().insert({
        accountId: label.accountId,
        shortName,
      });
    }
    return { ok: true };
  }

  public async saveBuckets(
    rows: Array<{ subcategoryId: number; bucket?: string | null }>,
  ) {
    for (const row of rows) {
      const bucket = bucketFromLabel(row.bucket || '');
      await this.bucketModel()
        .query()
        .delete()
        .where('subcategoryId', row.subcategoryId);
      if (!row.bucket) continue;
      if (!bucket) {
        throw new BadRequestException(
          'Each subcategory must use one of PCMO, DEO, MCO, INDUSTRIAL, GEAR OIL, or GREASE.',
        );
      }
      await this.bucketModel().query().insert({
        subcategoryId: row.subcategoryId,
        bucket,
      });
    }
    return { ok: true };
  }

  public async savePicks(
    picks: Array<{ billId: number; areaId?: number | null }>,
  ) {
    const billIds = picks.map((pick) => pick.billId);
    if (billIds.length) {
      await this.pickModel().query().delete().whereIn('billId', billIds);
    }
    const rows = picks.filter((pick) => pick.areaId);
    if (rows.length) {
      await this.pickModel().query().insert(
        rows.map((pick) => ({
          billId: pick.billId,
          areaId: pick.areaId,
        })),
      );
    }
    return { ok: true };
  }

  public async templateStatus() {
    const rows = await this.templateModel().query();
    const kinds = new Set(rows.map((row) => row.kind));
    return {
      outlet: kinds.has('outlet'),
      breakdown: kinds.has('breakdown'),
      buckets: RD_BUCKETS,
    };
  }

  public async saveTemplate(kind: string, file?: { originalname?: string; buffer?: Buffer }) {
    if (kind !== 'outlet' && kind !== 'breakdown') {
      throw new BadRequestException('Choose the outlet or the breakdown template.');
    }
    if (!file?.buffer?.length) {
      throw new BadRequestException('Choose an Excel file.');
    }
    const workbook = await workbookFromBuffer(file.buffer);
    if (kind === 'outlet') parseOutletTemplate(workbook);
    else parseBreakdownTemplate(workbook);
    const content = file.buffer.toString('base64');
    await this.templateModel().query().delete().where('kind', kind);
    await this.templateModel().query().insert({
      kind,
      filename: file.originalname || SHIPPED[kind],
      content,
    });
    return { ok: true };
  }

  public async resetTemplate(kind: string) {
    if (kind !== 'outlet' && kind !== 'breakdown') {
      throw new BadRequestException('Choose the outlet or the breakdown template.');
    }
    await this.templateModel().query().delete().where('kind', kind);
    return { ok: true };
  }

  public async bytes(kind: TemplateKind): Promise<Buffer> {
    const saved = await this.templateModel().query().findOne({ kind });
    if (saved?.content) {
      const buffer = Buffer.from(saved.content, 'base64');
      try {
        const workbook = await workbookFromBuffer(buffer);
        if (kind === 'outlet') parseOutletTemplate(workbook);
        else parseBreakdownTemplate(workbook);
        return buffer;
      } catch {
        return this.shippedBuffer(kind);
      }
    }
    return this.shippedBuffer(kind);
  }

  public async loadOutlet(): Promise<{
    workbook: ExcelJS.Workbook;
    template: OutletTemplate;
    replaced: boolean;
    warning: string | null;
  }> {
    return this.loadKind('outlet', parseOutletTemplate);
  }

  public async loadBreakdown() {
    return this.loadKind('breakdown', parseBreakdownTemplate);
  }

  private shippedBuffer(kind: TemplateKind): Buffer {
    const file = path.join(__dirname, 'assets', SHIPPED[kind]);
    if (!fs.existsSync(file)) {
      throw new BadRequestException(
        'The report template is missing from the server. Reload the page, and if it still fails, ask for the report files to be deployed again.',
      );
    }
    return fs.readFileSync(file);
  }

  private async loadKind<T>(
    kind: TemplateKind,
    parse: (workbook: ExcelJS.Workbook) => T,
  ): Promise<{
    workbook: ExcelJS.Workbook;
    template: T;
    replaced: boolean;
    warning: string | null;
  }> {
    const saved = await this.templateModel().query().findOne({ kind });
    if (saved?.content) {
      try {
        const workbook = await workbookFromBuffer(
          Buffer.from(saved.content, 'base64'),
        );
        return {
          workbook,
          template: parse(workbook),
          replaced: true,
          warning: null,
        };
      } catch (error) {
        const message =
          error instanceof BadRequestException
            ? String(error.message)
            : 'The saved template could not be read.';
        const workbook = await workbookFromBuffer(this.shippedBuffer(kind));
        return {
          workbook,
          template: parse(workbook),
          replaced: false,
          warning: `${message} The original template was used instead.`,
        };
      }
    }
    const workbook = await workbookFromBuffer(this.shippedBuffer(kind));
    return {
      workbook,
      template: parse(workbook),
      replaced: false,
      warning: null,
    };
  }
}
