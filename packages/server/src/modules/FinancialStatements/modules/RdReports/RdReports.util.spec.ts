jest.mock('@/modules/SaleInvoices/ComputeSaleInvoiceVat', () => ({ lineNetExVat: jest.fn() }));
import { BadRequestException } from '@nestjs/common';
import {
  crc32,
  isZipSignature,
  monthBounds,
  parseAreaId,
  readZip,
  zipStore,
} from './RdReports.util';

describe('monthBounds', () => {
  it('returns first and last day', () => {
    expect(monthBounds('2026-02')).toMatchObject({ from: '2026-02-01', to: '2026-02-28' });
    expect(monthBounds('2028-02').to).toBe('2028-02-29');
  });
  it('labels month and year', () => {
    expect(monthBounds('2026-12').label).toBe('DECEMBER 2026');
  });
  it.each(['2026-13', '2026-1', '26-01', '', 'abcd-ef'])('rejects %p', (value) => {
    expect(() => monthBounds(value)).toThrow(BadRequestException);
  });
});

describe('crc32', () => {
  it('matches the standard check value', () => {
    expect(crc32(Buffer.from('123456789'))).toBe(0xcbf43926);
    expect(crc32(Buffer.alloc(0))).toBe(0);
  });
});

describe('zipStore / readZip', () => {
  const files = [
    { name: 'a.txt', data: Buffer.from('hello hello hello hello hello hello') },
    { name: 'dir/b.bin', data: Buffer.from([1, 2, 3, 250, 251]) },
    { name: 'empty', data: Buffer.alloc(0) },
    { name: 'big.txt', data: Buffer.alloc(100000, 'x') },
  ];
  it('round-trips bytes', () => {
    const back = readZip(zipStore(files));
    files.forEach((f) => expect(back.get(f.name)?.equals(f.data)).toBe(true));
  });
  it('rejects entries over the size cap', () => {
    const zip = zipStore([{ name: 'z', data: Buffer.alloc(5000, 'a') }]);
    expect(() => readZip(zip, { maxEntryBytes: 100, maxTotalBytes: 1000 })).toThrow(
      BadRequestException,
    );
  });
  it('rejects garbage', () => {
    expect(() => readZip(Buffer.from('not a zip'))).toThrow(BadRequestException);
    expect(isZipSignature(Buffer.from('PK\x03\x04abcd', 'binary'))).toBe(true);
    expect(isZipSignature(Buffer.from('hello'))).toBe(false);
  });
});

describe('parseAreaId', () => {
  it('accepts undefined, all and positive integers', () => {
    expect(parseAreaId(undefined)).toBeUndefined();
    expect(parseAreaId('all')).toBeUndefined();
    expect(parseAreaId('7')).toBe(7);
  });
  it.each(['abc', '0', '-1', '1.5', '1e3', '', ' 2', '9999999999'])('rejects %p', (value) => {
    expect(() => parseAreaId(value)).toThrow(BadRequestException);
  });
});
