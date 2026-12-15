import { BadRequestException } from '@nestjs/common';
import { deflateRawSync, inflateRawSync } from 'zlib';
import * as moment from 'moment';
import { lineNetExVat } from '@/modules/SaleInvoices/ComputeSaleInvoiceVat';

export const RD_BUCKETS = [
  'PCMO',
  'DEO',
  'MCO',
  'INDUSTRIAL',
  'GEAR OIL',
  'GREASE',
] as const;

export type RdBucket = (typeof RD_BUCKETS)[number];

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function round3(value: number): number {
  return Math.round((value + Number.EPSILON) * 1000) / 1000;
}

export function round4(value: number): number {
  return Math.round((value + Number.EPSILON) * 10000) / 10000;
}

export function normalizeKey(value: string | null | undefined): string {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

export function bucketFromLabel(value: string | null | undefined): RdBucket | null {
  const key = normalizeKey(value);
  return RD_BUCKETS.find((bucket) => normalizeKey(bucket) === key) || null;
}

export function cellPlain(value: unknown): string {
  if (value == null) return '';
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return '';
    return String(value);
  }
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'object') {
    const record = value as {
      richText?: Array<{ text?: string }>;
      text?: string;
      result?: unknown;
    };
    if (Array.isArray(record.richText)) {
      return record.richText.map((part) => part.text || '').join('').trim();
    }
    if (typeof record.text === 'string') return record.text.trim();
    if (record.result != null && typeof record.result !== 'object') {
      return cellPlain(record.result);
    }
  }
  return '';
}

export function isFormulaValue(value: unknown): boolean {
  return Boolean(
    value &&
      typeof value === 'object' &&
      ('formula' in (value as object) || 'sharedFormula' in (value as object)),
  );
}

export function monthBounds(month: string): {
  from: string;
  to: string;
  label: string;
} {
  const parsed = moment(month, 'YYYY-MM', true);
  if (!parsed.isValid()) {
    throw new BadRequestException('Choose a month.');
  }
  return {
    from: parsed.clone().startOf('month').format('YYYY-MM-DD'),
    to: parsed.clone().endOf('month').format('YYYY-MM-DD'),
    label: parsed.format('MMMM YYYY').toUpperCase(),
  };
}

export function dateOnly(value: unknown): string | null {
  if (value == null || value === '') return null;
  const parsed = moment(value as moment.MomentInput);
  if (!parsed.isValid()) return null;
  return parsed.format('YYYY-MM-DD');
}

export function inMonth(value: unknown, from: string, to: string): boolean {
  const day = dateOnly(value);
  return Boolean(day && day >= from && day <= to);
}

export function invoiceVatRate(
  entries: Array<{ taxRate?: number | null }> | null | undefined,
): number {
  const found = (entries || []).find((entry) => Number(entry?.taxRate) > 0);
  return found ? Number(found.taxRate) : 0;
}

export function lineVatIncluded(
  entry: {
    quantity?: number | null;
    rate?: number | null;
    discount?: number | null;
    discountType?: string | null;
  },
  vatRatePercent: number,
): number {
  const net = lineNetExVat(entry);
  const rate = Number(vatRatePercent) || 0;
  return net * (1 + rate / 100);
}

export function safeFilePart(value: string): string {
  const cleaned = value.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return cleaned || 'area';
}

export function parseAreaId(value?: string): number | undefined {
  if (value === undefined || value === null || value === 'all') return undefined;
  if (!/^[1-9]\d{0,8}$/.test(String(value))) {
    throw new BadRequestException('Choose All areas or one area.');
  }
  return Number(value);
}

export function isZipSignature(buffer: Buffer): boolean {
  return (
    buffer.length >= 4 &&
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    buffer[2] === 0x03 &&
    buffer[3] === 0x04
  );
}

export const MAX_ZIP_ENTRIES = 2000;
export const MAX_ZIP_ENTRY_BYTES = 64 * 1024 * 1024;
export const MAX_ZIP_TOTAL_BYTES = 256 * 1024 * 1024;

/** Reads a zip (stored or deflate). Caps entry count and expanded size. */
export function readZip(
  buffer: Buffer,
  limits = { maxEntryBytes: MAX_ZIP_ENTRY_BYTES, maxTotalBytes: MAX_ZIP_TOTAL_BYTES },
): Map<string, Buffer> {
  const unreadable = () => new BadRequestException('The template file could not be read.');
  const marker = Buffer.from([0x50, 0x4b, 0x05, 0x06]);
  const eocd = buffer.lastIndexOf(marker);
  if (eocd < 0) throw unreadable();
  try {
    const count = buffer.readUInt16LE(eocd + 10);
    if (count > MAX_ZIP_ENTRIES) throw unreadable();
    let pos = buffer.readUInt32LE(eocd + 16);
    let total = 0;
    const files = new Map<string, Buffer>();
    for (let index = 0; index < count; index += 1) {
      if (buffer.readUInt32LE(pos) !== 0x02014b50) break;
      const method = buffer.readUInt16LE(pos + 10);
      const compSize = buffer.readUInt32LE(pos + 20);
      const nameLen = buffer.readUInt16LE(pos + 28);
      const extraLen = buffer.readUInt16LE(pos + 30);
      const commentLen = buffer.readUInt16LE(pos + 32);
      const localOffset = buffer.readUInt32LE(pos + 42);
      const name = buffer.slice(pos + 46, pos + 46 + nameLen).toString('utf8');
      const localNameLen = buffer.readUInt16LE(localOffset + 26);
      const localExtraLen = buffer.readUInt16LE(localOffset + 28);
      const dataStart = localOffset + 30 + localNameLen + localExtraLen;
      const compressed = buffer.slice(dataStart, dataStart + compSize);
      let data: Buffer | null = null;
      if (method === 0) {
        if (compressed.length > limits.maxEntryBytes) throw unreadable();
        data = Buffer.from(compressed);
      } else if (method === 8) {
        data = inflateRawSync(compressed, { maxOutputLength: limits.maxEntryBytes });
      }
      if (data) {
        total += data.length;
        if (total > limits.maxTotalBytes) throw unreadable();
        files.set(name, data);
      }
      pos += 46 + nameLen + extraLen + commentLen;
    }
    return files;
  } catch (error) {
    if (error instanceof BadRequestException) throw error;
    throw unreadable();
  }
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(buffer: Buffer): number {
  let crc = 0xffffffff;
  for (let index = 0; index < buffer.length; index += 1) {
    crc = CRC_TABLE[(crc ^ buffer[index]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function dosDateTime(now: Date): { time: number; date: number } {
  const year = Math.max(now.getFullYear(), 1980);
  return {
    time: (now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2),
    date: ((year - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate(),
  };
}

/** Zip writer: deflate (method 8) when it shrinks the entry, else stored (method 0). */
export function zipStore(
  files: Array<{ name: string; data: Buffer }>,
  now: Date = new Date(),
): Buffer {
  const { time, date } = dosDateTime(now);
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  files.forEach((file) => {
    const name = Buffer.from(file.name.replace(/\\/g, '/'), 'utf8');
    const crc = crc32(file.data);
    const size = file.data.length;
    const deflated = deflateRawSync(file.data);
    const useDeflate = deflated.length < size;
    const body = useDeflate ? deflated : file.data;
    const method = useDeflate ? 8 : 0;

    const local = Buffer.alloc(30 + name.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(method, 8);
    local.writeUInt16LE(time, 10);
    local.writeUInt16LE(date, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(body.length, 18);
    local.writeUInt32LE(size, 22);
    local.writeUInt16LE(name.length, 26);
    name.copy(local, 30);

    const central = Buffer.alloc(46 + name.length);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(method, 10);
    central.writeUInt16LE(time, 12);
    central.writeUInt16LE(date, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(body.length, 20);
    central.writeUInt32LE(size, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(offset, 42);
    name.copy(central, 46);

    locals.push(local, body);
    centrals.push(central);
    offset += local.length + body.length;
  });
  const centralBuf = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(centralBuf.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, centralBuf, end]);
}
