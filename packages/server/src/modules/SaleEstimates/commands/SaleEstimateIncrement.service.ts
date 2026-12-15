import { Inject, Injectable } from '@nestjs/common';
import { Knex } from 'knex';
import { SettingsStore } from '@/modules/Settings/SettingsStore';
import { SETTINGS_PROVIDER } from '@/modules/Settings/Settings.types';

const GROUP = 'sales_estimates';

function formatEstimateNumber(settingNo: unknown): string {
  const digits = String(settingNo ?? '').replace(/\D/g, '') || '1';
  return `EST-${digits.padStart(5, '0')}`;
}

@Injectable()
export class SaleEstimateIncrement {
  constructor(
    @Inject(SETTINGS_PROVIDER)
    private readonly settingsStore: () => SettingsStore,
  ) {}

  /**
   * Next estimate number, always `EST-00001`. The preferences switch
   * cannot turn this off.
   */
  public async getNextEstimateNumber(): Promise<string> {
    const store = await this.settingsStore();
    const settingNo = store.get({ group: GROUP, key: 'next_number' }, '00001');
    return formatEstimateNumber(settingNo);
  }

  /**
   * Next `EST-00001`, locked inside the estimate's own transaction.
   * A failed save rolls the counter back. Deleted numbers are not reused.
   */
  public async allocateNextNumber(trx: Knex.Transaction): Promise<string> {
    const row = await trx('settings')
      .where({ group: GROUP, key: 'next_number' })
      .forUpdate()
      .first();

    if (!row) {
      await trx('settings').insert([
        { group: GROUP, key: 'next_number', value: '00002' },
        { group: GROUP, key: 'number_prefix', value: 'EST-' },
        { group: GROUP, key: 'auto_increment', value: 'true' },
      ]);
      return 'EST-00001';
    }

    const n = parseInt(String(row.value).replace(/\D/g, ''), 10) || 1;
    await trx('settings')
      .where({ id: row.id })
      .update({ value: String(n + 1).padStart(5, '0') });
    await trx('settings')
      .where({ group: GROUP, key: 'number_prefix' })
      .update({ value: 'EST-' });
    return `EST-${String(n).padStart(5, '0')}`;
  }
}
