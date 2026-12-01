import { VatScheduleReport } from './VatSchedule.types';
import { csvRow, irdDate } from './VatSchedulePeriod';

export function ramisFilename(
  organizationTin: string,
  schedule: 's01' | 's02' | 's04',
  periodCode: string,
): string {
  const tin = organizationTin || 'ORGANIZATION';
  const number =
    schedule === 's01' ? '01' : schedule === 's02' ? '02' : '04';
  const submitted = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `${tin}_VAT_SCHEDULE${number}_${periodCode}_${submitted}_ORIGINAL_V1.csv`;
}

export function buildRamisCsv(
  report: VatScheduleReport,
  schedule: 's01' | 's02' | 's04',
): string {
  if (schedule === 's01') {
    const header = csvRow([
      'Serial No',
      'Invoice Date',
      'Tax Invoice No',
      "Purchaser's TIN",
      'Name of the Purchaser',
      'Description',
      'Value of supply',
      'VAT Amount',
    ]);
    const rows = report.s01Ramis.map((line) =>
      csvRow([
        line.serialNo,
        irdDate(line.invoiceDate),
        line.taxInvoiceNo,
        line.tin,
        line.name,
        line.description,
        line.valueOfSupply.toFixed(2),
        line.vatAmount.toFixed(2),
      ]),
    );
    return [header, ...rows].join('\r\n');
  }

  if (schedule === 's02') {
    const header = csvRow([
      'Serial No',
      'Invoice Date',
      'Tax Invoice No',
      "Supplier's TIN",
      'Name of the Supplier',
      'Description',
      'Value of purchase',
      'VAT Amount',
      'Disallowed VAT Amount',
    ]);
    const rows = report.s02.map((line) =>
      csvRow([
        line.serialNo,
        irdDate(line.invoiceDate),
        line.taxInvoiceNo,
        line.tin,
        line.name,
        line.description,
        line.valueOfSupply.toFixed(2),
        line.vatAmount.toFixed(2),
        line.disallowedVatAmount.toFixed(2),
      ]),
    );
    return [header, ...rows].join('\r\n');
  }

  const header = csvRow([
    'Serial No',
    'TIN No',
    'Invoice Date',
    'Invoice No',
    'Tax Credit / Tax Debit',
    'Date of Tax Credit Note / Tax Debit',
    'Tax Credit No / Tax Debit Note',
    'Value of Tax Credit Note / Tax Debit Note',
    'VAT Amount',
    'Issued by Me',
  ]);
  const rows = report.s04.map((line) =>
    csvRow([
      line.serialNo,
      line.tin,
      irdDate(line.invoiceDate),
      line.invoiceNo,
      line.noteKind,
      irdDate(line.noteDate),
      line.noteNo,
      line.valueOfNote.toFixed(2),
      line.vatAmount.toFixed(2),
      line.issuedByMe,
    ]),
  );
  return [header, ...rows].join('\r\n');
}
