import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { TenantModelProxy } from '@/modules/System/models/TenantBaseModel';
import { Bill } from '@/modules/Bills/models/Bill';
import { BillVatRecord } from '@/modules/GrnVat/models/BillVatRecord.model';
import { SETTINGS_PROVIDER } from '@/modules/Settings/Settings.types';
import { SettingsStore } from '@/modules/Settings/SettingsStore';
import { computeItemPriceLotUnitCosts } from '@/modules/ItemPriceLots/ComputeItemPriceLotCost';
import { getDefaultVatRatePercent } from '@/utils/default-vat-rate';
import { RdSettingsService } from './RdSettings.service';
import { RdSalesService } from './RdSales.service';
import {
  RD_BUCKETS,
  RdBucket,
  bucketFromLabel,
  dateOnly,
  monthBounds,
  normalizeKey,
  round2,
  round3,
} from './RdReports.util';
import {
  enableFullCalc,
  preserveTemplatePrint,
  workbookFromBuffer,
  writeTemplateCell,
} from './RdTemplate';

@Injectable()
export class RdBreakdownService {
  constructor(
    @Inject(Bill.name)
    private readonly billModel: TenantModelProxy<typeof Bill>,
    @Inject(BillVatRecord.name)
    private readonly vatModel: TenantModelProxy<typeof BillVatRecord>,
    @Inject(SETTINGS_PROVIDER)
    private readonly settingsStore: () => Promise<SettingsStore> | SettingsStore,
    private readonly settings: RdSettingsService,
    private readonly sales: RdSalesService,
  ) {}

  public async preview(month: string) {
    const built = await this.build(month);
    return {
      month,
      monthLabel: built.monthLabel,
      areas: built.areas,
      grns: built.grns,
      subcategories: built.subcategories,
      buckets: RD_BUCKETS,
      warnings: built.warnings,
      blockers: built.blockers,
      omitted: built.omitted,
      templateWarning: built.templateWarning,
      noArea: built.noArea,
    };
  }

  public async xlsx(month: string): Promise<Buffer> {
    const built = await this.build(month);
    if (built.blockers.length) {
      throw new BadRequestException(built.blockers.join(' '));
    }
    const bytes = await this.settings.bytes('breakdown');
    const workbook = await workbookFromBuffer(bytes);
    const sheet = workbook.getWorksheet('TOT') || workbook.worksheets[0];
    built.blocks.forEach((block) => {
      RD_BUCKETS.forEach((bucket) => {
        const col = block.columns[bucket];
        writeTemplateCell(
          sheet,
          block.primaryLitresRow,
          col,
          round3(block.primaryLitres[bucket] || 0),
        );
        writeTemplateCell(
          sheet,
          block.primaryValueRow,
          col,
          round2(block.primaryValue[bucket] || 0),
        );
        writeTemplateCell(
          sheet,
          block.secondaryLitresRow,
          col,
          round3(block.secondaryLitres[bucket] || 0),
        );
        writeTemplateCell(
          sheet,
          block.secondaryValueRow,
          col,
          round2(block.secondaryValue[bucket] || 0),
        );
      });
      writeTemplateCell(
        sheet,
        block.invoiceCountRow,
        block.invoiceCountCol,
        `INVOICE COUNT = ${block.invoiceCount}`,
      );
    });
    enableFullCalc(workbook);
    const filled = Buffer.from(await workbook.xlsx.writeBuffer());
    return preserveTemplatePrint(bytes, filled);
  }

  private async defaultVatRate(): Promise<number> {
    return getDefaultVatRatePercent(this.settingsStore);
  }

  private async build(month: string) {
    const bounds = monthBounds(month);
    const [sales, picks, areaInfo, subcategories, loaded, vatRateDefault] =
      await Promise.all([
        this.sales.loadMonth(month),
        this.settings.picks(),
        this.settings.areas(),
        this.settings.subcategories(),
        this.settings.loadBreakdown(),
        this.defaultVatRate(),
      ]);
    const maps = await this.settings.maps();
    const outlet = await this.settings.loadOutlet();
    const resolved = this.sales.resolveItems(sales.items, outlet.template, maps);
    const matchByItem = new Map(resolved.items.map((item) => [item.itemId, item]));
    const templateRowByKey = new Map(
      outlet.template.items.map((row) => [row.key, row]),
    );

    const pickByBill = new Map(picks.map((pick) => [pick.billId, pick.areaId]));
    const bills = await this.billModel()
      .query()
      .whereNotNull('openedAt')
      .withGraphFetched('[vendor, entries.item.subcategory]')
      .where((builder) => {
        builder.whereBetween('billDate', [bounds.from, bounds.to]);
        if (picks.length) {
          builder.orWhereIn(
            'id',
            picks.map((pick) => pick.billId),
          );
        }
      });
    const vatRows = bills.length
      ? await this.vatModel()
          .query()
          .whereIn(
            'billId',
            bills.map((bill) => bill.id),
          )
      : [];
    const vatByBill = new Map(vatRows.map((row) => [row.billId, Number(row.vatRatePercent)]));
    const areaById = new Map(areaInfo.areas.map((area) => [area.id, area]));
    const bucketBySubcategory = new Map(
      subcategories
        .filter((row) => row.savedBucket)
        .map((row) => [row.id, bucketFromLabel(row.savedBucket)]),
    );

    const warnings: string[] = [];
    const blockers: string[] = [];
    if (loaded.warning) warnings.push(loaded.warning);
    if (outlet.warning) warnings.push(outlet.warning);

    const emptyBuckets = () =>
      RD_BUCKETS.reduce(
        (result, bucket) => {
          result[bucket] = 0;
          return result;
        },
        {} as Record<RdBucket, number>,
      );

    const primaryLitres = new Map<number, Record<RdBucket, number>>();
    const primaryValue = new Map<number, Record<RdBucket, number>>();
    const ensure = (areaId: number) => {
      if (!primaryLitres.has(areaId)) primaryLitres.set(areaId, emptyBuckets());
      if (!primaryValue.has(areaId)) primaryValue.set(areaId, emptyBuckets());
    };

    const grns = bills
      .map((bill) => {
        const billDay = dateOnly(bill.billDate);
        const inSelectedMonth = Boolean(
          billDay && billDay >= bounds.from && billDay <= bounds.to,
        );
        const areaId = pickByBill.get(bill.id) || null;
        const inventory = (bill.entries || []).filter(
          (entry: any) => entry.item?.type === 'inventory',
        );
        const rate =
          vatByBill.get(bill.id) != null ? vatByBill.get(bill.id) : vatRateDefault;
        const costs = inventory.length
          ? computeItemPriceLotUnitCosts(
              {
                discount: bill.discount,
                discountType: bill.discountType,
                entries: inventory.map((entry: any) => ({
                  quantity: Number(entry.quantity) || 0,
                  rate: Number(entry.rate) || 0,
                  discount: entry.discount,
                  discountType: entry.discountType,
                })),
              },
              rate || 0,
            )
          : [];
        let stockTotal = 0;
        if (areaId && inSelectedMonth) {
          ensure(areaId);
          if (vatByBill.get(bill.id) == null) {
            warnings.push(
              `GRN ${bill.referenceNo || bill.billNumber || `#${bill.id}`} has no saved VAT record, so the default VAT rate of ${vatRateDefault}% was used for it.`,
            );
          }
          inventory.forEach((entry: any, index: number) => {
            const item = entry.item;
            const qty = Number(entry.quantity) || 0;
            const pack = item?.packSizeLitres == null ? null : Number(item.packSizeLitres);
            const bucket =
              (item?.subcategoryId && bucketBySubcategory.get(item.subcategoryId)) ||
              bucketFromLabel(item?.subcategory?.name) ||
              null;
            const lineValue = qty * (costs[index]?.unitCostNet || 0);
            stockTotal += lineValue;
            if (pack == null || !Number.isFinite(pack) || pack <= 0) {
              blockers.push(
                `${item?.name || 'An item'} on ${bill.referenceNo || bill.billNumber} has no pack size in litres (it must be more than 0).`,
              );
              return;
            }
            if (!bucket) {
              blockers.push(
                `${item?.name || 'An item'} on ${bill.referenceNo || bill.billNumber} has no product group. Set it to PCMO, DEO, MCO, INDUSTRIAL, GEAR OIL, or GREASE.`,
              );
              return;
            }
            const litres = primaryLitres.get(areaId);
            const values = primaryValue.get(areaId);
            litres[bucket] += qty * pack;
            values[bucket] += lineValue;
            const matched = matchByItem.get(entry.itemId);
            const templateBucket = bucketFromLabel(matched?.templateType || '');
            if (matched?.templateType && templateBucket && templateBucket !== bucket) {
              warnings.push(
                `${item?.name || 'An item'} is ${bucket} for purchases and ${matched.templateType} on the sales template. Secondary sales follow the template.`,
              );
            }
          });
        } else {
          inventory.forEach((entry: any, index: number) => {
            stockTotal += (Number(entry.quantity) || 0) * (costs[index]?.unitCostNet || 0);
          });
        }
        return {
          billId: bill.id,
          vendorName: (bill as any).vendor?.displayName || '',
          referenceNo: bill.referenceNo || '',
          billNumber: bill.billNumber || '',
          billDate: billDay,
          areaId,
          stale: Boolean(areaId && !inSelectedMonth),
          stockTotal: round2(stockTotal),
        };
      })
      .sort((left, right) => String(left.billDate).localeCompare(String(right.billDate)));

    const secondaryLitres = new Map<number, Record<RdBucket, number>>();
    const secondaryValue = new Map<number, Record<RdBucket, number>>();
    const omitted: Array<{ itemId: number; name: string; code: string; value: number }> = [];
    sales.cells.forEach((cell) => {
      const match = matchByItem.get(cell.itemId);
      if (!match?.templateRowKey) {
        if (!omitted.some((row) => row.itemId === cell.itemId)) {
          const item = sales.items.find((row) => row.itemId === cell.itemId);
          omitted.push({
            itemId: cell.itemId,
            name: item?.name || 'Item',
            code: item?.code || '',
            value: 0,
          });
        }
        const row = omitted.find((item) => item.itemId === cell.itemId);
        if (row) row.value = round2(row.value + cell.value);
        return;
      }
      const templateRow = templateRowByKey.get(match.templateRowKey);
      const bucket = bucketFromLabel(templateRow?.type || match.templateType);
      if (!bucket) {
        warnings.push(
          `${match.name} is on a template row whose type is not one of the six groups, so it is left out of secondary sales.`,
        );
        return;
      }
      if (!secondaryLitres.has(cell.areaId)) {
        secondaryLitres.set(cell.areaId, emptyBuckets());
        secondaryValue.set(cell.areaId, emptyBuckets());
      }
      const pack = templateRow?.packSize;
      const packValid = pack != null && Number.isFinite(pack) && pack > 0;
      if (!packValid) {
        warnings.push(
          `${match.name} is on a template row with no pack size, so its litres are counted as 0 in secondary sales.`,
        );
      }
      const litres = packValid ? cell.qty * pack : 0;
      secondaryLitres.get(cell.areaId)[bucket] += litres;
      secondaryValue.get(cell.areaId)[bucket] += cell.value;
    });

    const activeAreaIds = new Set<number>();
    sales.invoiceCount.forEach((row) => activeAreaIds.add(row.areaId));
    primaryLitres.forEach((_, areaId) => activeAreaIds.add(areaId));
    sales.cells.forEach((cell) => activeAreaIds.add(cell.areaId));

    const blocks = loaded.template.blocks.map((block) => {
      const area = areaInfo.areas.find((candidate) => {
        const title = normalizeKey(candidate.blockTitle || candidate.name);
        return title && title === normalizeKey(block.title);
      });
      return { block, area };
    });

    activeAreaIds.forEach((areaId) => {
      const area = areaById.get(areaId);
      const matched = blocks.some((row) => row.area?.id === areaId);
      if (!matched) {
        blockers.push(
          `${area?.name || 'An area'} has figures for this month but the breakdown template has no matching block. Set a block title that matches the template, such as RATHNAPURA.`,
        );
      }
    });

    const filled = blocks
      .filter((row) => row.area)
      .map((row) => {
        const areaId = row.area.id;
        const count =
          sales.invoiceCount.find((item) => item.areaId === areaId)?.count || 0;
        return {
          ...row.block,
          invoiceCount: count,
          primaryLitres: primaryLitres.get(areaId) || emptyBuckets(),
          primaryValue: primaryValue.get(areaId) || emptyBuckets(),
          secondaryLitres: secondaryLitres.get(areaId) || emptyBuckets(),
          secondaryValue: secondaryValue.get(areaId) || emptyBuckets(),
        };
      });

    const uniqueBlockers = Array.from(new Set(blockers));
    const uniqueWarnings = Array.from(new Set(warnings));
    return {
      monthLabel: bounds.label,
      areas: areaInfo.areas,
      grns,
      subcategories,
      warnings: uniqueWarnings,
      blockers: uniqueBlockers,
      omitted,
      templateWarning: loaded.warning,
      noArea: sales.noArea,
      blocks: filled,
    };
  }
}
