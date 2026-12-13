import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import { TenantModelProxy } from '@/modules/System/models/TenantBaseModel';
import { SaleInvoice } from '@/modules/SaleInvoices/models/SaleInvoice';
import { CreditNote } from '@/modules/CreditNotes/models/CreditNote';
import { RdSettingsService } from './RdSettings.service';
import {
  invoiceVatRate,
  lineVatIncluded,
  monthBounds,
  normalizeKey,
  round2,
  round4,
  safeFilePart,
  zipStore,
} from './RdReports.util';
import {
  OutletItemRow,
  OutletTemplate,
  enableFullCalc,
  parseOutletTemplate,
  preserveTemplatePrint,
  workbookFromBuffer,
  writeTemplateCell,
} from './RdTemplate';

export interface SalesItem {
  itemId: number;
  code: string;
  name: string;
  subcategoryId: number | null;
  subcategoryName: string | null;
  packSizeLitres: number | null;
}

export interface SalesCell {
  areaId: number;
  areaName: string;
  customerId: number;
  customerName: string;
  itemId: number;
  qty: number;
  value: number;
}

export interface MonthSales {
  month: string;
  monthLabel: string;
  items: SalesItem[];
  cells: SalesCell[];
  invoiceCount: Array<{ areaId: number; count: number }>;
  noArea: Array<{ customerName: string; qty: number; value: number }>;
}

@Injectable()
export class RdSalesService {
  constructor(
    @Inject(SaleInvoice.name)
    private readonly invoiceModel: TenantModelProxy<typeof SaleInvoice>,
    @Inject(CreditNote.name)
    private readonly creditNoteModel: TenantModelProxy<typeof CreditNote>,
    private readonly settings: RdSettingsService,
  ) {}

  public async loadMonth(month: string): Promise<MonthSales> {
    const bounds = monthBounds(month);
    const invoices = await this.invoiceModel()
      .query()
      .where('dmsStatus', 'delivered')
      .whereBetween('invoiceDate', [bounds.from, bounds.to])
      .withGraphFetched('[entries.item.subcategory, customer.area]');
    const credits = await this.creditNoteModel()
      .query()
      .whereNotNull('openedAt')
      .whereBetween('creditNoteDate', [bounds.from, bounds.to])
      .withGraphFetched('[entries.item.subcategory, customer.area]');

    const items = new Map<number, SalesItem>();
    const cells = new Map<string, SalesCell>();
    const noArea = new Map<string, { customerName: string; qty: number; value: number }>();
    const invoiceCount = new Map<number, number>();

    const addDocument = (doc: any, sign: number, countsInvoice: boolean) => {
      const rate = invoiceVatRate(doc.entries);
      const areaId = doc.customer?.areaId ? Number(doc.customer.areaId) : null;
      const areaName = doc.customer?.area?.name || '';
      const customerId = Number(doc.customerId) || 0;
      const customerName = doc.customer?.displayName || 'Customer';
      if (countsInvoice && areaId) {
        invoiceCount.set(areaId, (invoiceCount.get(areaId) || 0) + 1);
      }
      (doc.entries || []).forEach((entry: any) => {
        if (!entry.itemId) return;
        const item = entry.item;
        if (!items.has(entry.itemId)) {
          items.set(entry.itemId, {
            itemId: entry.itemId,
            code: item?.code == null ? '' : String(item.code).trim(),
            name: item?.name || 'Item',
            subcategoryId: item?.subcategoryId || null,
            subcategoryName: item?.subcategory?.name || null,
            packSizeLitres:
              item?.packSizeLitres == null ? null : Number(item.packSizeLitres),
          });
        }
        const qty = (Number(entry.quantity) || 0) * sign;
        const value = lineVatIncluded(entry, rate) * sign;
        if (!areaId) {
          const current = noArea.get(String(customerId)) || {
            customerName,
            qty: 0,
            value: 0,
          };
          current.qty += qty;
          current.value += value;
          noArea.set(String(customerId), current);
          return;
        }
        const key = `${areaId}:${customerId}:${entry.itemId}`;
        const current = cells.get(key) || {
          areaId,
          areaName,
          customerId,
          customerName,
          itemId: entry.itemId,
          qty: 0,
          value: 0,
        };
        current.qty += qty;
        current.value += value;
        cells.set(key, current);
      });
    };

    invoices.forEach((invoice) => addDocument(invoice, 1, true));
    credits.forEach((credit) => addDocument(credit, -1, false));

    return {
      month,
      monthLabel: bounds.label,
      items: Array.from(items.values()),
      cells: Array.from(cells.values()),
      invoiceCount: Array.from(invoiceCount.entries()).map(([areaId, count]) => ({
        areaId,
        count,
      })),
      noArea: Array.from(noArea.values())
        .map((row) => ({
          ...row,
          qty: round4(row.qty),
          value: round2(row.value),
        }))
        .filter((row) => row.qty !== 0 || row.value !== 0),
    };
  }

  public async preview(month: string, areaId?: number) {
    const [sales, loaded, maps, areaInfo] = await Promise.all([
      this.loadMonth(month),
      this.settings.loadOutlet(),
      this.settings.maps(),
      this.settings.areas(),
    ]);
    const areaCells = areaId
      ? sales.cells.filter((cell) => cell.areaId === areaId)
      : sales.cells;
    const itemIds = new Set(areaCells.map((cell) => cell.itemId));
    const resolved = this.resolveItems(
      sales.items.filter((item) => itemIds.has(item.itemId)),
      loaded.template,
      maps,
    );
    const totals = new Map<number, { qty: number; value: number }>();
    areaCells.forEach((cell) => {
      const current = totals.get(cell.itemId) || { qty: 0, value: 0 };
      current.qty += cell.qty;
      current.value += cell.value;
      totals.set(cell.itemId, current);
    });
    return {
      month,
      monthLabel: sales.monthLabel,
      organizationName: areaInfo.organizationName,
      areas: areaInfo.areas,
      templateRows: loaded.template.items.map((row) => ({
        key: row.key,
        partNo: row.partNo,
        description: row.description,
        type: row.type,
        packSize: row.packSize,
      })),
      templateWarning: loaded.warning,
      slotCount: loaded.template.slots.length,
      items: resolved.items.map((item) => ({
        ...item,
        qty: round4(totals.get(item.itemId)?.qty || 0),
        value: round2(totals.get(item.itemId)?.value || 0),
      })),
      warnings: resolved.warnings,
      omitted: resolved.omitted.map((item) => ({
        ...item,
        qty: round4(totals.get(item.itemId)?.qty || 0),
        value: round2(totals.get(item.itemId)?.value || 0),
      })),
      noArea: sales.noArea,
    };
  }

  public async download(month: string, areaId?: number) {
    const sales = await this.loadMonth(month);
    const bytes = await this.settings.bytes('outlet');
    const areaInfo = await this.settings.areas();
    const maps = await this.settings.maps();
    const areas = areaId
      ? areaInfo.areas.filter((area) => area.id === areaId)
      : areaInfo.areas.filter((area) =>
          sales.cells.some((cell) => cell.areaId === area.id),
        );
    if (areaId && !areas.length) {
      throw new BadRequestException('That area was not found.');
    }
    if (!areaId && !areas.length) {
      throw new BadRequestException(
        'There are no delivered invoices or credit notes for an area in this month.',
      );
    }

    const files: Array<{ name: string; data: Buffer }> = [];
    for (const area of areas) {
      const workbook = await workbookFromBuffer(Buffer.from(bytes));
      const template = parseOutletTemplate(workbook);
      const buffer = await this.fillArea(
        workbook,
        template,
        sales,
        area,
        maps,
        areaInfo.organizationName,
      );
      files.push({
        name: `RD Sales ${safeFilePart(area.name)} ${month}.xlsx`,
        data: preserveTemplatePrint(bytes, buffer),
      });
    }
    if (files.length === 1) {
      return {
        buffer: files[0].data,
        filename: files[0].name,
        mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      };
    }
    return {
      buffer: zipStore(files),
      filename: `RD Sales ${month}.zip`,
      mime: 'application/zip',
    };
  }

  public resolveItems(
    items: SalesItem[],
    template: OutletTemplate,
    maps: Array<{ itemId: number; templateRowKey: string | null; skipped: boolean }>,
  ) {
    const byKey = new Map(template.items.map((row) => [row.key, row]));
    const byPart = new Map(
      template.items.filter((row) => row.partNo).map((row) => [row.partNo, row]),
    );
    const saved = new Map(maps.map((row) => [row.itemId, row]));
    const warnings: string[] = [];
    const omitted: SalesItem[] = [];
    const resolved = items.map((item) => {
      const map = saved.get(item.itemId);
      let row: OutletItemRow | undefined;
      let source: 'saved' | 'code' | 'description' | 'skipped' = 'code';
      if (map?.skipped) {
        source = 'skipped';
      } else if (map?.templateRowKey && byKey.has(map.templateRowKey)) {
        row = byKey.get(map.templateRowKey);
        source = 'saved';
      } else if (item.code && byPart.has(item.code)) {
        row = byPart.get(item.code);
        source = 'code';
      } else {
        const descKey = `desc:${normalizeKey(item.name)}`;
        if (byKey.has(descKey)) {
          row = byKey.get(descKey);
          source = 'description';
        }
      }
      if (!row) {
        omitted.push(item);
      } else if (
        row.packSize != null &&
        item.packSizeLitres != null &&
        Math.abs(row.packSize - item.packSizeLitres) > 0.001
      ) {
        warnings.push(
          `${item.name} pack size on the template is ${row.packSize}, and on the item it is ${item.packSizeLitres}. Litres use the template pack size.`,
        );
      }
      return {
        itemId: item.itemId,
        code: item.code,
        name: item.name,
        subcategoryName: item.subcategoryName,
        templateRowKey: row?.key || '',
        templateLabel: row ? `${row.partNo ? `${row.partNo} ` : ''}${row.description}` : '',
        templateType: row?.type || '',
        templatePackSize: row?.packSize ?? null,
        matchSource: source,
      };
    });
    return { items: resolved, warnings, omitted };
  }

  private async fillArea(
    workbook: ExcelJS.Workbook,
    template: OutletTemplate,
    sales: MonthSales,
    area: {
      id: number;
      name: string;
      salesPersonName: string;
      distributorName: string;
    },
    maps: Array<{ itemId: number; templateRowKey: string | null; skipped: boolean }>,
    organizationName: string,
  ) {
    const sheet = workbook.getWorksheet('Lubricants') || workbook.worksheets[0];
    const cells = sales.cells.filter((cell) => cell.areaId === area.id);
    const itemIds = new Set(cells.map((cell) => cell.itemId));
    const resolved = this.resolveItems(
      sales.items.filter((item) => itemIds.has(item.itemId)),
      template,
      maps,
    );
    const rowByKey = new Map(template.items.map((row) => [row.key, row]));
    const customers = new Map<number, string>();
    cells.forEach((cell) => {
      const match = resolved.items.find((item) => item.itemId === cell.itemId);
      if (!match?.templateRowKey) return;
      if (!customers.has(cell.customerId)) customers.set(cell.customerId, cell.customerName);
    });
    const nets = new Map<number, { qty: number; value: number }>();
    cells.forEach((cell) => {
      const match = resolved.items.find((item) => item.itemId === cell.itemId);
      if (!match?.templateRowKey) return;
      const current = nets.get(cell.customerId) || { qty: 0, value: 0 };
      current.qty += cell.qty;
      current.value += cell.value;
      nets.set(cell.customerId, current);
    });
    const used = Array.from(customers.entries())
      .filter(([customerId]) => {
        const net = nets.get(customerId);
        return net && (round4(net.qty) !== 0 || round2(net.value) !== 0);
      })
      .sort((left, right) => left[1].localeCompare(right[1]));
    if (used.length > template.slots.length) {
      throw new BadRequestException(
        `${area.name} has ${used.length} customers and the template has ${template.slots.length} columns. Add columns to the template, then upload it.`,
      );
    }

    const distributor = area.distributorName || organizationName || '';
    if (template.salesPersonCell) {
      writeTemplateCell(
        sheet,
        template.salesPersonCell.row,
        template.salesPersonCell.col,
        area.salesPersonName || '',
      );
    }
    if (template.distributorCell) {
      writeTemplateCell(
        sheet,
        template.distributorCell.row,
        template.distributorCell.col,
        distributor,
      );
    }
    if (template.areaCell) {
      writeTemplateCell(sheet, template.areaCell.row, template.areaCell.col, area.name);
    }
    if (template.monthCell) {
      writeTemplateCell(
        sheet,
        template.monthCell.row,
        template.monthCell.col,
        sales.monthLabel,
      );
    }

    template.slots.forEach((slot) => {
      writeTemplateCell(sheet, template.headerRow, slot.qtyCol, null);
    });
    used.forEach(([customerId, name], index) => {
      const slot = template.slots[index];
      writeTemplateCell(sheet, template.headerRow, slot.qtyCol, name);
      template.items.forEach((itemRow) => {
        writeTemplateCell(sheet, itemRow.row, slot.qtyCol, 0);
        writeTemplateCell(sheet, itemRow.row, slot.valueCol, 0);
      });
      const byItem = cells.filter((cell) => cell.customerId === customerId);
      byItem.forEach((cell) => {
        const match = resolved.items.find((item) => item.itemId === cell.itemId);
        const templateRow = match?.templateRowKey
          ? rowByKey.get(match.templateRowKey)
          : undefined;
        if (!templateRow) return;
        const qtyCell = sheet.getCell(templateRow.row, slot.qtyCol);
        const valueCell = sheet.getCell(templateRow.row, slot.valueCol);
        const qtyNow = Number(qtyCell.value) || 0;
        const valueNow = Number(valueCell.value) || 0;
        writeTemplateCell(sheet, templateRow.row, slot.qtyCol, round4(qtyNow + cell.qty));
        writeTemplateCell(
          sheet,
          templateRow.row,
          slot.valueCol,
          round2(valueNow + cell.value),
        );
      });
    });

    enableFullCalc(workbook);
    return Buffer.from(await workbook.xlsx.writeBuffer());
  }
}
