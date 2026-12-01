import * as moment from 'moment';

export const IRD_INCLUSIVE_TIN = '100902885';

export function ramisPeriodCode(
  toDate: string,
  kind: 'monthly' | 'quarterly' = 'monthly',
): string {
  const date = moment(toDate);
  const yy = date.format('YY');
  const month = date.month();
  const quarter = Math.floor(month / 3) + 1;
  const monthOfQuarter = (month % 3) + 1;
  if (kind === 'quarterly') {
    return `${yy}${quarter}0`;
  }
  return `${yy}${quarter}${monthOfQuarter}`;
}

export function irdDate(value?: string | Date | null): string {
  if (!value) {
    return '';
  }
  const date = moment(value);
  return date.isValid() ? date.format('MM/DD/YYYY') : '';
}

export function isoDate(value?: string | Date | null): string {
  if (!value) {
    return '';
  }
  const date = moment(value);
  return date.isValid() ? date.format('YYYY-MM-DD') : '';
}

export function money2(value: number): number {
  return Math.round((Number(value) || 0) * 100) / 100;
}

export function csvEscape(value: string | number | null | undefined): string {
  const text = value == null ? '' : String(value);
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function csvRow(values: Array<string | number | null | undefined>): string {
  return values.map(csvEscape).join(',');
}
