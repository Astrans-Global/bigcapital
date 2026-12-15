import { BadRequestException } from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import {
  RD_BUCKETS,
  RdBucket,
  bucketFromLabel,
  cellPlain,
  isFormulaValue,
  normalizeKey,
  readZip,
  zipStore,
} from './RdReports.util';

export interface OutletSlot {
  qtyCol: number;
  valueCol: number;
}

export interface OutletItemRow {
  row: number;
  key: string;
  partNo: string;
  type: string;
  description: string;
  packSize: number | null;
}

export interface OutletTemplate {
  headerRow: number;
  salesPersonCell: { row: number; col: number } | null;
  distributorCell: { row: number; col: number } | null;
  areaCell: { row: number; col: number } | null;
  monthCell: { row: number; col: number } | null;
  slots: OutletSlot[];
  items: OutletItemRow[];
}

export interface BreakdownBlock {
  title: string;
  titleRow: number;
  titleCol: number;
  columns: Record<RdBucket, number>;
  primaryLitresRow: number;
  primaryValueRow: number;
  secondaryLitresRow: number;
  secondaryValueRow: number;
  invoiceCountRow: number;
  invoiceCountCol: number;
}

export interface BreakdownTemplate {
  blocks: BreakdownBlock[];
}

function sheetText(sheet: ExcelJS.Worksheet, row: number, col: number): string {
  return cellPlain(sheet.getCell(row, col).value);
}

function findHeader(
  sheet: ExcelJS.Worksheet,
  labels: string[],
): { row: number; col: number } | null {
  const wanted = new Set(labels.map((label) => normalizeKey(label)));
  const lastRow = Math.max(sheet.rowCount, 1);
  const lastCol = Math.max(sheet.columnCount, 1);
  for (let row = 1; row <= Math.min(lastRow, 30); row += 1) {
    for (let col = 1; col <= lastCol; col += 1) {
      const text = normalizeKey(sheetText(sheet, row, col));
      if (wanted.has(text)) return { row, col };
    }
  }
  return null;
}

function rowKey(partNo: string, description: string): string {
  if (partNo) return partNo;
  return `desc:${normalizeKey(description)}`;
}

export function parseOutletTemplate(workbook: ExcelJS.Workbook): OutletTemplate {
  const sheet =
    workbook.getWorksheet('Lubricants') || workbook.worksheets[0];
  if (!sheet) {
    throw new BadRequestException(
      'The outlet template needs a Lubricants sheet.',
    );
  }

  const part = findHeader(sheet, ['PART NO.', 'PART NO', 'PART NUMBER']);
  const description = findHeader(sheet, ['DESCRIPTION']);
  const pack = findHeader(sheet, ['PACK SIZE']);
  if (!part || !description || !pack || part.row !== description.row) {
    throw new BadRequestException(
      'The outlet template needs PART NO., DESCRIPTION, and PACK SIZE on the same header row.',
    );
  }

  const headerRow = part.row;
  let labelRow = 0;
  const slots: OutletSlot[] = [];
  const lastCol = Math.max(sheet.columnCount, 1);
  for (let row = headerRow; row <= Math.min(headerRow + 3, sheet.rowCount); row += 1) {
    const found: OutletSlot[] = [];
    for (let col = 1; col <= lastCol; col += 1) {
      const label = normalizeKey(sheetText(sheet, row, col));
      if (label !== 'qty') continue;
      const volume = normalizeKey(sheetText(sheet, row, col + 1));
      const value = normalizeKey(sheetText(sheet, row, col + 2));
      if (volume === 'volume' && value === 'value') {
        found.push({
          qtyCol: col,
          valueCol: col + 2,
        });
      }
    }
    if (found.length) {
      labelRow = row;
      slots.push(...found);
      break;
    }
  }
  if (!labelRow || !slots.length) {
    throw new BadRequestException(
      'The outlet template needs Qty, Volume, and Value columns for each customer.',
    );
  }

  const typeCol =
    description.col - part.col === 2 ? part.col + 1 : null;
  const items: OutletItemRow[] = [];
  const seen = new Set<string>();
  for (let row = labelRow + 1; row <= sheet.rowCount; row += 1) {
    const descriptionText = sheetText(sheet, row, description.col);
    if (!descriptionText) continue;
    if (/^(grand total|sub total)/i.test(descriptionText)) continue;
    const partNo = sheetText(sheet, row, part.col);
    const key = rowKey(partNo, descriptionText);
    if (seen.has(key)) {
      throw new BadRequestException(
        `The outlet template has two rows for "${partNo || descriptionText}".`,
      );
    }
    seen.add(key);
    const packText = sheetText(sheet, row, pack.col);
    const packSize = packText === '' ? null : Number(packText);
    items.push({
      row,
      key,
      partNo,
      type: typeCol ? sheetText(sheet, row, typeCol) : '',
      description: descriptionText,
      packSize: Number.isFinite(packSize) ? packSize : null,
    });
  }
  if (!items.length) {
    throw new BadRequestException(
      'The outlet template has no product rows.',
    );
  }

  const labelCell = (
    pattern: RegExp,
  ): { row: number; col: number } | null => {
    for (let row = 1; row <= Math.min(headerRow, 12); row += 1) {
      for (let col = 1; col <= 4; col += 1) {
        if (pattern.test(sheetText(sheet, row, col))) {
          return { row, col: col + 1 };
        }
      }
    }
    return null;
  };

  return {
    headerRow,
    salesPersonCell: labelCell(/sales person/i),
    distributorCell: labelCell(/distributor/i),
    areaCell: labelCell(/areas?/i),
    monthCell: labelCell(/month/i),
    slots,
    items,
  };
}

function masterCell(cell: ExcelJS.Cell): ExcelJS.Cell {
  const merged = cell as ExcelJS.Cell & { isMerged?: boolean; master?: ExcelJS.Cell };
  if (merged.isMerged && merged.master) return merged.master;
  return cell;
}

export function writeTemplateCell(
  sheet: ExcelJS.Worksheet,
  row: number,
  col: number,
  value: ExcelJS.CellValue,
) {
  const cell = masterCell(sheet.getCell(row, col));
  if (isFormulaValue(cell.value)) return;
  cell.value = value;
}

function findBlockColumns(
  sheet: ExcelJS.Worksheet,
  row: number,
): Record<RdBucket, number> | null {
  const columns = {} as Record<RdBucket, number>;
  for (let col = 1; col <= sheet.columnCount; col += 1) {
    const bucket = bucketFromLabel(sheetText(sheet, row, col));
    if (bucket) columns[bucket] = col;
  }
  return RD_BUCKETS.every((bucket) => columns[bucket]) ? columns : null;
}

function findLabelRow(
  sheet: ExcelJS.Worksheet,
  start: number,
  end: number,
  label: string,
): number | null {
  const wanted = normalizeKey(label);
  const accepts = (text: string) =>
    text === wanted || (wanted === 'litres' && text === 'liters');
  for (let row = start; row <= end; row += 1) {
    for (let col = 1; col <= Math.min(sheet.columnCount, 6); col += 1) {
      if (accepts(normalizeKey(sheetText(sheet, row, col)))) return row;
    }
  }
  return null;
}

function rowHas(sheet: ExcelJS.Worksheet, row: number, pattern: RegExp): { col: number } | null {
  for (let col = 1; col <= sheet.columnCount; col += 1) {
    if (pattern.test(sheetText(sheet, row, col))) return { col };
  }
  return null;
}

export function parseBreakdownTemplate(
  workbook: ExcelJS.Workbook,
): BreakdownTemplate {
  const sheet = workbook.getWorksheet('TOT') || workbook.worksheets[0];
  if (!sheet) {
    throw new BadRequestException('The breakdown template needs a sheet.');
  }
  const blocks: BreakdownBlock[] = [];
  for (let row = 1; row <= sheet.rowCount; row += 1) {
    const primary = rowHas(sheet, row, /^primary sales$/i);
    if (!primary) continue;
    let title = '';
    let titleCol = 2;
    const titleRow = row - 1;
    if (titleRow >= 1) {
      for (let col = 1; col <= sheet.columnCount; col += 1) {
        const text = sheetText(sheet, titleRow, col);
        if (text && !/^primary sales$/i.test(text)) {
          title = text;
          titleCol = col;
          break;
        }
      }
    }
    const end = Math.min(sheet.rowCount, row + 16);
    let headerRow = 0;
    let columns: Record<RdBucket, number> | null = null;
    for (let scan = row + 1; scan <= end; scan += 1) {
      const found = findBlockColumns(sheet, scan);
      if (found) {
        headerRow = scan;
        columns = found;
        break;
      }
    }
    const primaryLitres = headerRow
      ? findLabelRow(sheet, headerRow + 1, end, 'litres')
      : null;
    const primaryValue = primaryLitres
      ? findLabelRow(sheet, primaryLitres + 1, end, 'value')
      : null;
    let secondaryRow = 0;
    let invoiceCol = 0;
    for (let scan = (primaryValue || row) + 1; scan <= end; scan += 1) {
      if (rowHas(sheet, scan, /^secondary sales$/i)) {
        secondaryRow = scan;
        const count = rowHas(sheet, scan, /^invoice count/i);
        invoiceCol = count?.col || 0;
        break;
      }
    }
    let secondaryHeader = 0;
    let secondaryColumns: Record<RdBucket, number> | null = null;
    for (let scan = secondaryRow + 1; scan <= end; scan += 1) {
      const found = findBlockColumns(sheet, scan);
      if (found) {
        secondaryHeader = scan;
        secondaryColumns = found;
        break;
      }
    }
    const secondaryLitres = secondaryHeader
      ? findLabelRow(sheet, secondaryHeader + 1, end, 'litres')
      : null;
    const secondaryValue = secondaryLitres
      ? findLabelRow(sheet, secondaryLitres + 1, end, 'value')
      : null;
    if (
      !title ||
      !columns ||
      !primaryLitres ||
      !primaryValue ||
      !secondaryRow ||
      !invoiceCol ||
      !secondaryColumns ||
      !secondaryLitres ||
      !secondaryValue
    ) {
      throw new BadRequestException(
        'The breakdown template block is missing its area name, the six product columns, litres, value, or the invoice count.',
      );
    }
    blocks.push({
      title,
      titleRow,
      titleCol,
      columns,
      primaryLitresRow: primaryLitres,
      primaryValueRow: primaryValue,
      secondaryLitresRow: secondaryLitres,
      secondaryValueRow: secondaryValue,
      invoiceCountRow: secondaryRow,
      invoiceCountCol: invoiceCol,
    });
  }
  if (!blocks.length) {
    throw new BadRequestException(
      'The breakdown template needs a Primary sales block for each area.',
    );
  }
  return { blocks };
}

export async function workbookFromBuffer(content: Buffer): Promise<ExcelJS.Workbook> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(content as unknown as ExcelJS.Buffer);
  return workbook;
}

const AFTER_PAGE_SETUP = [
  'headerFooter', 'rowBreaks', 'colBreaks', 'customProperties', 'cellWatches',
  'ignoredErrors', 'smartTags', 'drawing', 'legacyDrawing', 'legacyDrawingHF',
  'drawingHF', 'picture', 'oleObjects', 'controls', 'webPublishItems', 'tableParts', 'extLst',
];
const AFTER_PAGE_MARGINS = ['pageSetup', ...AFTER_PAGE_SETUP];

function insertBeforeFirst(xml: string, tags: string[], fragment: string): string {
  const found = new RegExp(`<(?:${tags.join('|')})\\b`).exec(xml);
  if (found) return xml.slice(0, found.index) + fragment + xml.slice(found.index);
  return xml.replace('</worksheet>', () => `${fragment}</worksheet>`);
}

function replaceSelfClosing(
  xml: string,
  tag: 'pageMargins' | 'pageSetup',
  sourceXml: string,
): string {
  const match = sourceXml.match(new RegExp(`<${tag}\\b[^>]*/>`));
  if (!match) return xml;
  const fragment = match[0].replace(/\s+r:id="[^"]*"/, '');
  const existing = new RegExp(`<${tag}\\b[^>]*/>`);
  if (existing.test(xml)) return xml.replace(existing, () => fragment);
  return insertBeforeFirst(
    xml,
    tag === 'pageMargins' ? AFTER_PAGE_MARGINS : AFTER_PAGE_SETUP,
    fragment,
  );
}

function mergeContentTypes(source: string, filled: string, copied: string[]): string {
  let xml = filled;
  copied.forEach((name) => {
    const part = `/${name.replace(/^\/+/, '')}`;
    if (xml.includes(`PartName="${part}"`)) return;
    const override = source.match(
      new RegExp(`<Override PartName="${part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*/>`),
    );
    if (override) xml = xml.replace('</Types>', `${override[0]}</Types>`);
  });
  if (copied.some((name) => name.endsWith('.bin')) && !xml.includes('Extension="bin"')) {
    const bin = source.match(/<Default Extension="bin"[^>]*\/>/);
    if (bin) xml = xml.replace('</Types>', `${bin[0]}</Types>`);
  }
  return xml;
}

/**
 * ExcelJS rewrites page setup and drops the template's printer settings.
 * Put those parts back from the template so the download keeps its print layout.
 */
export function preserveTemplatePrint(source: Buffer, filled: Buffer): Buffer {
  const original = readZip(source);
  const output = readZip(filled);
  const copied: string[] = [];
  original.forEach((data, name) => {
    if (name.endsWith('.xml') && name.startsWith('xl/worksheets/sheet') && output.has(name)) {
      let xml = output.get(name).toString('utf8');
      const sourceXml = data.toString('utf8');
      xml = replaceSelfClosing(xml, 'pageMargins', sourceXml);
      xml = replaceSelfClosing(xml, 'pageSetup', sourceXml);
      output.set(name, Buffer.from(xml));
      return;
    }
    if (
      !output.has(name) &&
      name !== 'xl/calcChain.xml' &&
      name !== 'xl/metadata.xml' &&
      !name.endsWith('/')
    ) {
      output.set(name, data);
      copied.push(name);
    }
  });
  const typesName = '[Content_Types].xml';
  if (output.has(typesName) && original.has(typesName)) {
    output.set(
      typesName,
      Buffer.from(
        mergeContentTypes(
          original.get(typesName).toString('utf8'),
          output.get(typesName).toString('utf8'),
          copied,
        ),
      ),
    );
  }
  return zipStore(
    Array.from(output.entries())
      .filter(([name]) => name && !name.endsWith('/'))
      .map(([name, data]) => ({ name, data })),
  );
}

export function enableFullCalc(workbook: ExcelJS.Workbook) {
  const book = workbook as ExcelJS.Workbook & {
    calcProperties?: { fullCalcOnLoad?: boolean };
  };
  book.calcProperties = {
    ...(book.calcProperties || {}),
    fullCalcOnLoad: true,
  };
}
