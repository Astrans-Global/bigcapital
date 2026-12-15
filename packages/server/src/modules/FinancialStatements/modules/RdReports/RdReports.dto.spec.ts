jest.mock('@/modules/SaleInvoices/ComputeSaleInvoiceVat', () => ({ lineNetExVat: jest.fn() }));
import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { RdMonthQueryDto } from './RdReports.dto';

const errorsFor = (areaId?: unknown) =>
  validate(plainToInstance(RdMonthQueryDto, { month: '2026-12', areaId }), { whitelist: true });

describe('RdMonthQueryDto.areaId', () => {
  it.each([undefined, 'all', '1', '123456789'])('accepts %p', async (value) => {
    expect(await errorsFor(value)).toHaveLength(0);
  });
  it.each(['abc', '0', '-3', '1.5', '', '1000000000'])('rejects %p', async (value) => {
    expect((await errorsFor(value)).length).toBeGreaterThan(0);
  });
});
