import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { Knex } from 'knex';
import * as ExcelJS from 'exceljs';
import { TenantModelProxy } from '@/modules/System/models/TenantBaseModel';
import { UnitOfWork } from '@/modules/Tenancy/TenancyDB/UnitOfWork.service';
import { CustomerArea } from '@/modules/CustomerAreas/models/CustomerArea.model';
import { Account } from '@/modules/Accounts/models/Account.model';
import { Item } from '@/modules/Items/models/Item';
import { Bill } from '@/modules/Bills/models/Bill';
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
import { bucketFromLabel, isZipSignature, readZip } from './RdReports.util';
import {
  OutletTemplate,
  parseBreakdownTemplate,
  parseOutletTemplate,
  workbookFromBuffer,
} from './RdTemplate';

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
    private readonly uow: UnitOfWork,
    @Inject(Item.name)
    private readonly itemModel: TenantModelProxy<typeof Item>,
    @Inject(Bill.name)
    private readonly billModel: TenantModelProxy<typeof Bill>,
  ) {}

  private lastBy<T>(rows: T[], key: (row: T) => number): T[] {
    return Array.from(new Map(rows.map((row) => [key(row), row])).values());
  }

  private async assertAllExist(
    model: () => any,
    ids: number[],
    trx: Knex.Transaction,
    message: string,
    extra?: (query: any) => any,
  ) {
    if (!ids.length) return;
    let query = model().query(trx).whereIn('id', ids);
    if (extra) query = extra(query);
    const found = await query.select('id');
    if (found.length !== ids.length) throw new BadRequestException(message);
  }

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
    const rows = this.lastBy(maps, (map) => map.itemId);
    return this.uow.withTransaction(async (trx: Knex.Transaction) => {
      const ids = rows.map((row) => row.itemId);
      await this.assertAllExist(this.itemModel, ids, trx, 'One of the items was not found.');
      const inserts = rows
        .map((row) => {
          const key = (row.templateRowKey || '').trim();
          if (row.skipped) return { itemId: row.itemId, templateRowKey: null, skipped: true };
          if (key) return { itemId: row.itemId, templateRowKey: key, skipped: false };
          return null;
        })
        .filter(Boolean);
      if (ids.length) await this.mapModel().query(trx).delete().whereIn('itemId', ids);
      if (inserts.length) await this.mapModel().query(trx).insert(inserts as any);
      return { ok: true };
    });
  }

  public async saveAreas(
    areas: Array<{
      areaId: number;
      salesPersonName?: string | null;
      distributorName?: string | null;
      blockTitle?: string | null;
    }>,
  ) {
    const rows = this.lastBy(areas, (area) => area.areaId);
    return this.uow.withTransaction(async (trx: Knex.Transaction) => {
      await this.assertAllExist(
        this.areaModel,
        rows.map((row) => row.areaId),
        trx,
        'One of the areas was not found.',
      );
      for (const area of rows) {
        const patch = {
          salesPersonName: area.salesPersonName || null,
          distributorName: area.distributorName || null,
          blockTitle: area.blockTitle || null,
        };
        const existing = await this.areaSettingModel()
          .query(trx)
          .findOne({ areaId: area.areaId });
        if (existing) {
          await this.areaSettingModel()
            .query(trx)
            .patch(patch)
            .where('areaId', area.areaId);
        } else {
          await this.areaSettingModel().query(trx).insert({
            areaId: area.areaId,
            ...patch,
          });
        }
      }
      return { ok: true };
    });
  }

  public async saveBanks(
    labels: Array<{ accountId: number; shortName?: string | null }>,
  ) {
    const rows = this.lastBy(labels, (label) => label.accountId);
    return this.uow.withTransaction(async (trx: Knex.Transaction) => {
      const ids = rows.map((row) => row.accountId);
      await this.assertAllExist(
        this.accountModel,
        ids,
        trx,
        'One of the bank accounts was not found.',
        (query) => query.where('accountType', 'bank'),
      );
      const inserts = rows
        .map((row) => ({ accountId: row.accountId, shortName: (row.shortName || '').trim() }))
        .filter((row) => row.shortName);
      if (ids.length) await this.bankLabelModel().query(trx).delete().whereIn('accountId', ids);
      if (inserts.length) await this.bankLabelModel().query(trx).insert(inserts);
      return { ok: true };
    });
  }

  public async saveBuckets(
    rows: Array<{ subcategoryId: number; bucket?: string | null }>,
  ) {
    const parsed = this.lastBy(rows, (row) => row.subcategoryId).map((row) => {
      const raw = (row.bucket || '').trim();
      const bucket = raw ? bucketFromLabel(raw) : null;
      if (raw && !bucket) {
        throw new BadRequestException(
          'Each subcategory must use one of PCMO, DEO, MCO, INDUSTRIAL, GEAR OIL, or GREASE.',
        );
      }
      return { subcategoryId: row.subcategoryId, bucket };
    });
    return this.uow.withTransaction(async (trx: Knex.Transaction) => {
      const ids = parsed.map((row) => row.subcategoryId);
      await this.assertAllExist(
        this.subcategoryModel,
        ids,
        trx,
        'One of the subcategories was not found.',
      );
      const inserts = parsed.filter((row) => row.bucket);
      if (ids.length) await this.bucketModel().query(trx).delete().whereIn('subcategoryId', ids);
      if (inserts.length) await this.bucketModel().query(trx).insert(inserts as any);
      return { ok: true };
    });
  }

  public async savePicks(
    picks: Array<{ billId: number; areaId?: number | null }>,
  ) {
    const rows = this.lastBy(picks, (pick) => pick.billId);
    const chosen = rows.filter((pick) => pick.areaId);
    return this.uow.withTransaction(async (trx: Knex.Transaction) => {
      if (chosen.length) {
        await this.assertAllExist(
          this.areaModel,
          Array.from(new Set(chosen.map((pick) => pick.areaId as number))),
          trx,
          'One of the areas was not found.',
        );
        const bills = await this.billModel()
          .query(trx)
          .whereIn('id', chosen.map((pick) => pick.billId))
          .withGraphFetched('entries.item');
        const byId = new Map(bills.map((bill) => [bill.id, bill]));
        for (const pick of chosen) {
          const bill = byId.get(pick.billId);
          if (!bill) throw new BadRequestException('One of the GRNs was not found.');
          const label = bill.referenceNo || bill.billNumber || `#${bill.id}`;
          if (!bill.openedAt) {
            throw new BadRequestException(`GRN ${label} is not opened yet.`);
          }
          const hasStock = (bill.entries || []).some((entry: any) => entry.item?.type === 'inventory');
          if (!hasStock) {
            throw new BadRequestException(`GRN ${label} has no stock items.`);
          }
        }
      }
      const billIds = rows.map((pick) => pick.billId);
      if (billIds.length) await this.pickModel().query(trx).delete().whereIn('billId', billIds);
      if (chosen.length) {
        await this.pickModel()
          .query(trx)
          .insert(chosen.map((pick) => ({ billId: pick.billId, areaId: pick.areaId })) as any);
      }
      return { ok: true };
    });
  }

  public async saveTemplate(kind: string, file?: { originalname?: string; buffer?: Buffer }) {
    if (kind !== 'outlet' && kind !== 'breakdown') {
      throw new BadRequestException('Choose the outlet or the breakdown template.');
    }
    if (!file?.buffer?.length) {
      throw new BadRequestException('Choose an Excel file.');
    }
    const invalid = () => new BadRequestException('Choose a valid Excel (.xlsx) file.');
    if (!isZipSignature(file.buffer)) throw invalid();
    let workbook: ExcelJS.Workbook;
    try {
      readZip(file.buffer);
      workbook = await workbookFromBuffer(file.buffer);
    } catch {
      throw invalid();
    }
    if (kind === 'outlet') parseOutletTemplate(workbook);
    else parseBreakdownTemplate(workbook);

    const content = file.buffer.toString('base64');
    const filename = String(file.originalname || SHIPPED[kind]).slice(0, 255);
    return this.uow.withTransaction(async (trx: Knex.Transaction) => {
      const existing = await this.templateModel().query(trx).findOne({ kind });
      if (existing) {
        await this.templateModel().query(trx).patch({ filename, content }).where('kind', kind);
      } else {
        await this.templateModel().query(trx).insert({ kind, filename, content });
      }
      return { ok: true };
    });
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
