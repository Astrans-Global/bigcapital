import { SettingsStore } from '@/modules/Settings/SettingsStore';

// See docs/ops/PHASE1.md: "Settings: VAT % (default 18)".
export const DEFAULT_VAT_RATE_PERCENT_FALLBACK = 18;

export async function getDefaultVatRatePercent(
  settingsStore: () => Promise<SettingsStore> | SettingsStore,
): Promise<number> {
  const settings = await settingsStore();
  const value = settings.get(
    { group: 'astrans_ops', key: 'default_vat_rate_percent' },
    DEFAULT_VAT_RATE_PERCENT_FALLBACK,
  );
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : DEFAULT_VAT_RATE_PERCENT_FALLBACK;
}
