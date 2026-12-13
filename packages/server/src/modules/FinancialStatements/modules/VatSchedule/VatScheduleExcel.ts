import * as ExcelJS from 'exceljs';
import * as moment from 'moment';
import {
  VatScheduleLine,
  VatScheduleReport,
  VatScheduleS02Line,
  VatScheduleS04Line,
} from './VatSchedule.types';

const HEADER_FILL = '95B3D7';
const BANNER_FILL = 'D9D9D9';
const MONEY_FORMAT = '#,##0.00';
const THIN: ExcelJS.Border = {
  style: 'thin',
  color: { argb: 'FF000000' },
};
const BOX: Partial<ExcelJS.Borders> = {
  top: THIN,
  left: THIN,
  bottom: THIN,
  right: THIN,
};

type SheetColumn = {
  key: string;
  label: string;
  width: number;
  type: 'text' | 'date' | 'money' | 'int';
};

function styleHeader(cell: ExcelJS.Cell) {
  cell.font = {
    name: 'Calibri',
    size: 11,
    bold: true,
    color: { argb: 'FF000000' },
  };
  cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  cell.border = BOX;
  cell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: `FF${HEADER_FILL}` },
  };
}

function writeBanner(sheet: ExcelJS.Worksheet, title: string, colCount: number) {
  const row = sheet.getRow(1);
  row.height = 22;
  sheet.mergeCells(1, 1, 1, colCount);
  const cell = row.getCell(1);
  cell.value = title;
  cell.font = { name: 'Calibri', size: 16, bold: true };
  cell.alignment = { horizontal: 'center', vertical: 'middle' };
  cell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: `FF${BANNER_FILL}` },
  };
  for (let i = 1; i <= colCount; i += 1) {
    row.getCell(i).border = BOX;
  }
}

function writeHeaders(sheet: ExcelJS.Worksheet, columns: SheetColumn[]) {
  columns.forEach((col, index) => {
    sheet.getColumn(index + 1).width = col.width;
  });
  const header = sheet.getRow(2);
  header.height = 28;
  columns.forEach((col, index) => {
    const cell = header.getCell(index + 1);
    cell.value = col.label;
    styleHeader(cell);
  });
}

function writeCell(
  cell: ExcelJS.Cell,
  column: SheetColumn,
  value: unknown,
) {
  cell.border = BOX;
  cell.font = { name: 'Calibri', size: 11 };
  if (column.type === 'date') {
    const parsed = moment(value as string);
    cell.value = parsed.isValid() ? parsed.toDate() : String(value || '');
    cell.numFmt = 'mm/dd/yyyy';
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
  } else if (column.type === 'money') {
    cell.value = Number(value || 0);
    cell.numFmt = MONEY_FORMAT;
  } else if (column.type === 'int') {
    cell.value = Number(value || 0);
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
  } else {
    cell.value = value == null ? '' : String(value);
  }
}

function writeRows<T extends Record<string, any>>(
  sheet: ExcelJS.Worksheet,
  columns: SheetColumn[],
  rows: T[],
  moneyKeys: string[],
) {
  const totals: Record<string, number> = {};
  rows.forEach((row, rowIndex) => {
    const excelRow = sheet.getRow(3 + rowIndex);
    columns.forEach((col, index) => {
      writeCell(excelRow.getCell(index + 1), col, row[col.key]);
      if (col.type === 'money') {
        totals[col.key] = (totals[col.key] || 0) + Number(row[col.key] || 0);
      }
    });
  });

  const totalRow = sheet.getRow(3 + rows.length);
  columns.forEach((col, index) => {
    const cell = totalRow.getCell(index + 1);
    cell.border = BOX;
    cell.font = { name: 'Calibri', size: 11, bold: true };
    if (index === 0) {
      cell.value = 'Total';
    } else if (moneyKeys.includes(col.key)) {
      cell.value = totals[col.key] || 0;
      cell.numFmt = MONEY_FORMAT;
    } else {
      cell.value = '';
    }
  });
}

function addLineSheet(
  workbook: ExcelJS.Workbook,
  name: string,
  title: string,
  columns: SheetColumn[],
  rows: Array<Record<string, any>>,
  moneyKeys: string[],
) {
  const sheet = workbook.addWorksheet(name, {
    views: [{ state: 'frozen', ySplit: 2 }],
    pageSetup: {
      orientation: 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      paperSize: 9,
    },
  });
  writeBanner(sheet, title, columns.length);
  writeHeaders(sheet, columns);
  writeRows(sheet, columns, rows, moneyKeys);
}

function s01Columns(): SheetColumn[] {
  return [
    { key: 'serialNo', label: 'Serial No', width: 10, type: 'int' },
    { key: 'invoiceDate', label: 'Invoice Date', width: 14, type: 'date' },
    { key: 'taxInvoiceNo', label: 'Tax Invoice No', width: 18, type: 'text' },
    { key: 'tin', label: "Purchaser's TIN", width: 14, type: 'text' },
    { key: 'name', label: 'Name of the Purchaser', width: 28, type: 'text' },
    { key: 'description', label: 'Description', width: 28, type: 'text' },
    { key: 'valueOfSupply', label: 'Value of supply', width: 16, type: 'money' },
    { key: 'vatAmount', label: 'VAT Amount', width: 14, type: 'money' },
    { key: 'flagsText', label: 'Flags', width: 24, type: 'text' },
  ];
}

function withFlags<T extends { flags?: string[] }>(rows: T[]) {
  return rows.map((row) => ({
    ...row,
    flagsText: (row.flags || []).join(', '),
  }));
}

function addSummarySheet(workbook: ExcelJS.Workbook, report: VatScheduleReport) {
  const sheet = workbook.addWorksheet('Summary');
  writeBanner(sheet, 'VAT Schedule Summary', 2);
  sheet.getColumn(1).width = 36;
  sheet.getColumn(2).width = 18;
  const header = sheet.getRow(2);
  header.getCell(1).value = 'Item';
  header.getCell(2).value = 'Amount';
  styleHeader(header.getCell(1));
  styleHeader(header.getCell(2));

  const lines: Array<[string, number | string]> = [
    ['Period from', report.query.fromDate],
    ['Period to', report.query.toDate],
    ['Period kind', report.query.periodKind],
    ['RAMIS period code', report.meta.periodCode],
    ['Organization TIN', report.meta.organizationTin],
    ['VAT customer supplies (ex-VAT)', report.summary.vatCustomerSupplies],
    ['VAT customer output VAT', report.summary.vatCustomerVat],
    ['Inclusive (non-TIN) supplies', report.summary.inclusiveSupplies],
    ['Inclusive output VAT', report.summary.inclusiveVat],
    ['Output VAT', report.summary.outputVat],
    ['Issued credit-note VAT (S04, Issued by Me = Y)', report.summary.issuedCreditNoteVat],
    ['Local input VAT (S02)', report.summary.inputVat],
    ['Disallowed VAT', report.summary.disallowedVat],
    ['Supplier credit-note VAT (Issued by Me = N)', report.summary.supplierCreditNoteVat],
    ['Supplier debit-note VAT (Issued by Me = N)', report.summary.supplierDebitNoteVat],
    ['Imports, exports, deemed input', 'Nothing to file'],
    [
      report.summary.netPayable >= 0
        ? 'Net VAT payable'
        : 'Net VAT refundable',
      Math.abs(report.summary.netPayable),
    ],
    ['S01 VAT-customer lines', report.summary.s01VatCustomerCount],
    ['S01 inclusive invoices', report.summary.s01InclusiveCount],
    ['S02 purchase lines', report.summary.s02Count],
    ['S04 credit-note lines', report.summary.s04Count],
  ];

  lines.forEach((line, index) => {
    const row = sheet.getRow(3 + index);
    row.getCell(1).value = line[0];
    row.getCell(1).border = BOX;
    const valueCell = row.getCell(2);
    valueCell.border = BOX;
    if (typeof line[1] === 'number') {
      valueCell.value = line[1];
      valueCell.numFmt = MONEY_FORMAT;
    } else {
      valueCell.value = line[1];
    }
  });
}

export async function buildVatScheduleWorkbook(
  report: VatScheduleReport,
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  addSummarySheet(workbook, report);

  addLineSheet(
    workbook,
    'S01 VAT customers',
    'S01 Output — VAT customers',
    s01Columns(),
    withFlags(report.s01VatCustomers),
    ['valueOfSupply', 'vatAmount'],
  );
  addLineSheet(
    workbook,
    'S01 Inclusive detail',
    'S01 Inclusive invoices (non-TIN, audit)',
    s01Columns(),
    withFlags(report.s01InclusiveDetail),
    ['valueOfSupply', 'vatAmount'],
  );
  addLineSheet(
    workbook,
    'S01 RAMIS',
    'S01 RAMIS (VAT customers + inclusive totals)',
    s01Columns(),
    withFlags(report.s01Ramis),
    ['valueOfSupply', 'vatAmount'],
  );

  const s02Columns: SheetColumn[] = [
    { key: 'serialNo', label: 'Serial No', width: 10, type: 'int' },
    { key: 'invoiceDate', label: 'Invoice Date', width: 14, type: 'date' },
    { key: 'taxInvoiceNo', label: 'Tax Invoice No', width: 18, type: 'text' },
    { key: 'tin', label: "Supplier's TIN", width: 14, type: 'text' },
    { key: 'name', label: 'Name of the Supplier', width: 28, type: 'text' },
    { key: 'description', label: 'Description', width: 20, type: 'text' },
    {
      key: 'valueOfSupply',
      label: 'Value of purchase',
      width: 16,
      type: 'money',
    },
    { key: 'vatAmount', label: 'VAT Amount', width: 14, type: 'money' },
    {
      key: 'disallowedVatAmount',
      label: 'Disallowed VAT',
      width: 14,
      type: 'money',
    },
    { key: 'flagsText', label: 'Flags', width: 24, type: 'text' },
  ];
  addLineSheet(
    workbook,
    'S02 Local purchases',
    'S02 Local purchases',
    s02Columns,
    withFlags(report.s02 as VatScheduleS02Line[]),
    ['valueOfSupply', 'vatAmount', 'disallowedVatAmount'],
  );

  const s04Columns: SheetColumn[] = [
    { key: 'serialNo', label: 'Serial No', width: 10, type: 'int' },
    { key: 'tin', label: 'TIN No', width: 14, type: 'text' },
    { key: 'invoiceDate', label: 'Invoice Date', width: 14, type: 'date' },
    { key: 'invoiceNo', label: 'Invoice No', width: 16, type: 'text' },
    { key: 'noteKind', label: 'Credit / Debit', width: 12, type: 'text' },
    { key: 'noteDate', label: 'Note Date', width: 14, type: 'date' },
    { key: 'noteNo', label: 'Note No', width: 16, type: 'text' },
    { key: 'valueOfNote', label: 'Value of note', width: 16, type: 'money' },
    { key: 'vatAmount', label: 'VAT Amount', width: 14, type: 'money' },
    { key: 'issuedByMe', label: 'Issued by Me', width: 12, type: 'text' },
    { key: 'flagsText', label: 'Flags', width: 24, type: 'text' },
  ];
  addLineSheet(
    workbook,
    'S04 Credit notes',
    'S04 Credit and debit notes',
    s04Columns,
    withFlags(report.s04 as VatScheduleS04Line[]),
    ['valueOfNote', 'vatAmount'],
  );

  if (report.meta.organizationName) {
    workbook.eachSheet((sheet) => {
      sheet.headerFooter.oddHeader = `&L${report.meta.organizationName}&CVAT Schedule ${report.meta.periodCode}&R${report.query.fromDate} to ${report.query.toDate}`;
    });
  }

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

export type { VatScheduleLine };
