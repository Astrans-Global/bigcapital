/**
 * Report page paths grouped by the home-page report topic they belong to.
 * Used by DashboardBackLink so "Back to list" returns to the topic page.
 *
 * KEEP IN SYNC with the report links in constants/homepageOptions.tsx
 * (reportTopics) and constants/sidebarMenu.tsx. After any change run:
 * node packages/webapp/scripts/check-report-routes.cjs
 *
 * Plain data only. No JSX and no component imports, because this file is
 * loaded on every dashboard page.
 */
export const REPORT_TOPIC_HREFS: Record<string, readonly string[]> = {
  accounting: [
    '/financial-reports/balance-sheet',
    '/financial-reports/trial-balance-sheet',
    '/financial-reports/profit-loss-sheet',
    '/financial-reports/cash-flow',
    '/financial-reports/journal-sheet',
    '/financial-reports/general-ledger',
    '/financial-reports/outstanding-aging-summary',
    '/financial-reports/rd-outstanding-aging-summary',
    '/financial-reports/payable-aging-summary',
  ],
  sales: [
    '/financial-reports/sales-by-items',
    '/financial-reports/transactions-by-customers',
    '/financial-reports/customers-balance-summary',
    '/reports/secondary-pnl',
    '/financial-reports/rd-sales',
    '/financial-reports/rd-sales-breakdown',
  ],
  purchases: [
    '/financial-reports/purchases-by-items',
    '/financial-reports/transactions-by-vendors',
    '/financial-reports/vendors-balance-summary',
  ],
  inventory: [
    '/financial-reports/inventory-item-details',
    '/financial-reports/inventory-valuation',
    '/reports/warehouse-inventory',
  ],
  tax: [
    '/financial-reports/sales-tax-liability-summary',
    '/financial-reports/vat-schedule',
  ],
  collections: ['/financial-reports/rd-collection'],
};

/** Returns the topic id (for example "sales") that lists this path, or null. */
export function reportTopicByPath(pathname?: string | null): string | null {
  const path = String(pathname || '').replace(/\/+$/, '');
  if (!path) return null;
  const ids = Object.keys(REPORT_TOPIC_HREFS);
  for (let i = 0; i < ids.length; i += 1) {
    if (REPORT_TOPIC_HREFS[ids[i]].includes(path)) return ids[i];
  }
  return null;
}
