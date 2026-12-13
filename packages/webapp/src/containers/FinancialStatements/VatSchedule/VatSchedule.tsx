import React, { useMemo, useState } from 'react';
import moment from 'moment';
import styled from 'styled-components';
import {
  Button,
  Classes,
  FormGroup,
  HTMLSelect,
  NavbarGroup,
  Tab,
  Tabs,
  Tag,
} from '@blueprintjs/core';
import {
  DashboardActionsBar,
  DashboardPageContent,
  FinancialSheet,
} from '@/components';
import { FinancialReportPage } from '../FinancialReportPage';
import {
  useVatScheduleRamisCsv,
  useVatScheduleXlsx,
} from '@/hooks/query/vat-schedule';
import { VatScheduleBoot, useVatScheduleContext } from './VatScheduleBoot';

function money(value: number | undefined) {
  return Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function defaultQuery() {
  return {
    fromDate: moment().startOf('month').format('YYYY-MM-DD'),
    toDate: moment().endOf('month').format('YYYY-MM-DD'),
    periodKind: 'monthly' as const,
  };
}

export function VatSchedule() {
  const [draft, setDraft] = useState(defaultQuery);
  const [applied, setApplied] = useState(defaultQuery);

  return (
    <VatScheduleBoot query={applied}>
      <FinancialReportPage name="vat-schedule">
        <VatScheduleActions />
        <DashboardPageContent>
          <FilterBar>
            <FormGroup label="From" inline>
              <input
                type="date"
                value={draft.fromDate}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    fromDate: event.target.value,
                  }))
                }
              />
            </FormGroup>
            <FormGroup label="To" inline>
              <input
                type="date"
                value={draft.toDate}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    toDate: event.target.value,
                  }))
                }
              />
            </FormGroup>
            <FormGroup label="Period code" inline>
              <HTMLSelect
                value={draft.periodKind}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    periodKind: event.currentTarget.value as
                      | 'monthly'
                      | 'quarterly',
                  }))
                }
              >
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
              </HTMLSelect>
            </FormGroup>
            <Button intent="primary" onClick={() => setApplied(draft)}>
              Calculate
            </Button>
          </FilterBar>
          <VatScheduleBody />
        </DashboardPageContent>
      </FinancialReportPage>
    </VatScheduleBoot>
  );
}

function VatScheduleActions() {
  const { refetch, isLoading, query, report } = useVatScheduleContext();
  const xlsx = useVatScheduleXlsx(query);
  const s01 = useVatScheduleRamisCsv(query, 's01');
  const s02 = useVatScheduleRamisCsv(query, 's02');
  const s04 = useVatScheduleRamisCsv(query, 's04');

  return (
    <DashboardActionsBar>
      <NavbarGroup>
        <Button
          className={Classes.MINIMAL}
          icon="refresh"
          text="Recalc report"
          loading={isLoading}
          onClick={() => refetch()}
        />
        <Button
          className={Classes.MINIMAL}
          icon="download"
          text="Excel"
          loading={xlsx.isPending}
          onClick={() => xlsx.mutateAsync()}
        />
        <Button
          className={Classes.MINIMAL}
          text="RAMIS S01 CSV"
          loading={s01.isPending}
          onClick={() => s01.mutateAsync()}
        />
        <Button
          className={Classes.MINIMAL}
          text="RAMIS S02 CSV"
          loading={s02.isPending}
          onClick={() => s02.mutateAsync()}
        />
        <Button
          className={Classes.MINIMAL}
          text="RAMIS S04 CSV"
          loading={s04.isPending}
          onClick={() => s04.mutateAsync()}
        />
      </NavbarGroup>
      {report?.meta?.periodCode && (
        <NavbarGroup>
          <Tag minimal>Period {report.meta.periodCode}</Tag>
        </NavbarGroup>
      )}
    </DashboardActionsBar>
  );
}

function VatScheduleBody() {
  const { report, isLoading } = useVatScheduleContext();
  const meta = report?.meta;
  const summary = report?.summary;

  return (
    <FinancialSheet
      companyName={meta?.organizationName}
      sheetType="VAT Schedule"
      dateText={
        report
          ? `${report.query.fromDate} to ${report.query.toDate}`
          : undefined
      }
      fullWidth={true}
    >
      {isLoading && !report && <p>Loading VAT schedule…</p>}
      {report && (
        <Tabs
          id="vat-schedule-tabs"
          defaultSelectedTabId="summary"
          renderActiveTabPanelOnly
        >
          <Tab
            id="summary"
            title="Summary"
            panel={<SummaryPanel summary={summary} meta={meta} />}
          />
          <Tab
            id="s01"
            title={`S01 Output (${summary?.s01VatCustomerCount || 0})`}
            panel={
              <ScheduleTable
                columns={s01Columns}
                rows={report.s01VatCustomers}
              />
            }
          />
          <Tab
            id="inclusive"
            title={`S01 Inclusive (${summary?.s01InclusiveCount || 0})`}
            panel={
              <ScheduleTable
                columns={s01Columns}
                rows={report.s01InclusiveDetail}
              />
            }
          />
          <Tab
            id="s02"
            title={`S02 Purchases (${summary?.s02Count || 0})`}
            panel={
              <ScheduleTable columns={s02Columns} rows={report.s02} />
            }
          />
          <Tab
            id="s04"
            title={`S04 Credit and debit notes (${summary?.s04Count || 0})`}
            panel={
              <ScheduleTable columns={s04Columns} rows={report.s04} />
            }
          />
        </Tabs>
      )}
    </FinancialSheet>
  );
}

function SummaryPanel({ summary, meta }: { summary: any; meta: any }) {
  if (!summary) {
    return null;
  }
  const netLabel =
    summary.netPayable >= 0 ? 'Net VAT payable' : 'Net VAT refundable';
  return (
    <SummaryGrid>
      <SummaryCard>
        <h3>Output</h3>
        <Row label="VAT customer supplies" value={money(summary.vatCustomerSupplies)} />
        <Row label="VAT customer output VAT" value={money(summary.vatCustomerVat)} />
        <Row
          label="Inclusive (non-TIN) supplies"
          value={money(summary.inclusiveSupplies)}
        />
        <Row label="Inclusive output VAT" value={money(summary.inclusiveVat)} />
        <Row label="Output VAT" value={money(summary.outputVat)} strong />
      </SummaryCard>
      <SummaryCard>
        <h3>Input and credits</h3>
        <Row label="Local input VAT (S02)" value={money(summary.inputVat)} />
        <Row label="Disallowed VAT" value={money(summary.disallowedVat)} />
        <Row
          label="Notes you issued (S04 Y)"
          value={money(summary.issuedCreditNoteVat)}
        />
        <Row
          label="Supplier credit notes (S04 N)"
          value={money(summary.supplierCreditNoteVat)}
        />
        <Row
          label="Supplier debit notes (S04 N)"
          value={money(summary.supplierDebitNoteVat)}
        />
        <Row label={netLabel} value={money(Math.abs(summary.netPayable))} strong />
      </SummaryCard>
      <SummaryCard>
        <h3>Filing</h3>
        <Row label="Organization TIN" value={meta?.organizationTin || '—'} />
        <Row label="RAMIS period code" value={meta?.periodCode || '—'} />
        <Row label="S01 VAT-customer lines" value={String(summary.s01VatCustomerCount)} />
        <Row label="S01 inclusive invoices" value={String(summary.s01InclusiveCount)} />
        <Row label="S02 purchase lines" value={String(summary.s02Count)} />
        <Row label="S04 credit-note lines" value={String(summary.s04Count)} />
        <p className="hint">
          Inclusive invoices collapse to dummy TIN 100902885 on the RAMIS S01
          CSV. Bill Reference is the supplier tax-invoice number. Nothing to
          file for imports, exports, or deemed input. This report does not
          post journals or upload to IRD. Supplier notes opened before VAT
          was stored are flagged “VAT not on this note”.
        </p>
      </SummaryCard>
    </SummaryGrid>
  );
}

function Row({
  label,
  value,
  strong,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className={strong ? 'row strong' : 'row'}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}

const s01Columns = [
  { key: 'serialNo', label: '#' },
  { key: 'invoiceDate', label: 'Invoice date' },
  { key: 'taxInvoiceNo', label: 'Tax invoice no' },
  { key: 'tin', label: 'Purchaser TIN' },
  { key: 'name', label: 'Name' },
  { key: 'description', label: 'Description' },
  { key: 'valueOfSupply', label: 'Value of supply', money: true },
  { key: 'vatAmount', label: 'VAT', money: true },
  { key: 'flags', label: 'Flags', flags: true },
];

const s02Columns = [
  { key: 'serialNo', label: '#' },
  { key: 'invoiceDate', label: 'Bill date' },
  { key: 'taxInvoiceNo', label: 'Tax invoice no' },
  { key: 'tin', label: 'Supplier TIN' },
  { key: 'name', label: 'Supplier' },
  { key: 'description', label: 'Description' },
  { key: 'valueOfSupply', label: 'Value of purchase', money: true },
  { key: 'vatAmount', label: 'VAT', money: true },
  { key: 'disallowedVatAmount', label: 'Disallowed', money: true },
  { key: 'flags', label: 'Flags', flags: true },
];

const s04Columns = [
  { key: 'serialNo', label: '#' },
  { key: 'tin', label: 'TIN' },
  { key: 'invoiceDate', label: 'Invoice date' },
  { key: 'invoiceNo', label: 'Invoice no' },
  { key: 'noteKind', label: 'Credit / Debit' },
  { key: 'noteDate', label: 'Note date' },
  { key: 'noteNo', label: 'Note no' },
  { key: 'valueOfNote', label: 'Value', money: true },
  { key: 'vatAmount', label: 'VAT', money: true },
  { key: 'issuedByMe', label: 'Issued by me' },
  { key: 'flags', label: 'Flags', flags: true },
];

function ScheduleTable({
  columns,
  rows,
}: {
  columns: Array<{ key: string; label: string; money?: boolean; flags?: boolean }>;
  rows: any[];
}) {
  const data = rows || [];
  const totals = useMemo(() => {
    const next: Record<string, number> = {};
    columns.forEach((col) => {
      if (col.money) {
        next[col.key] = data.reduce(
          (sum, row) => sum + Number(row[col.key] || 0),
          0,
        );
      }
    });
    return next;
  }, [columns, data]);

  return (
    <TableWrap>
      <table>
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key}>{col.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 && (
            <tr>
              <td colSpan={columns.length}>No lines in this period.</td>
            </tr>
          )}
          {data.map((row, index) => (
            <tr key={row.serialNo || index}>
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={
                    col.money ? 'money' : col.flags ? 'flags' : undefined
                  }
                >
                  {col.flags
                    ? (row.flags || []).join(', ')
                    : col.money
                    ? money(row[col.key])
                    : row[col.key] ?? ''}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {data.length > 0 && (
          <tfoot>
            <tr>
              {columns.map((col, index) => (
                <td key={col.key} className={col.money ? 'money' : undefined}>
                  {index === 0
                    ? 'Total'
                    : col.money
                    ? money(totals[col.key])
                    : ''}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </TableWrap>
  );
}

const FilterBar = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 16px;
  padding: 12px 16px 0;
`;

const SummaryGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 16px;
  padding: 8px 0 16px;
`;

const SummaryCard = styled.div`
  border: 1px solid var(--color-datatable-head-border, #d6d6d6);
  border-radius: 4px;
  padding: 12px 14px;

  h3 {
    margin: 0 0 10px;
    font-size: 14px;
  }

  .row {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    padding: 4px 0;
    font-size: 13px;
  }

  .row.strong {
    font-weight: 700;
    border-top: 1px solid var(--color-datatable-head-border, #d6d6d6);
    margin-top: 6px;
    padding-top: 8px;
  }

  .hint {
    margin: 12px 0 0;
    font-size: 12px;
    opacity: 0.8;
  }
`;

const TableWrap = styled.div`
  overflow: auto;
  padding: 8px 0 20px;

  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12px;
  }

  th,
  td {
    border: 1px solid #e2e2e2;
    padding: 6px 8px;
    text-align: left;
    vertical-align: top;
  }

  th {
    background: #95b3d7;
    color: #111;
    font-weight: 600;
    white-space: nowrap;
  }

  td.money,
  th.money {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }

  td.flags {
    color: #a82a2a;
    white-space: nowrap;
  }

  tfoot td {
    font-weight: 700;
  }

  .bp4-dark & {
    th {
      background: #3d5a80;
      color: var(--color-light-gray4, #fff);
    }

    th,
    td {
      border-color: var(--color-dark-gray5, #3d4b5d);
    }

    td.flags {
      color: #ff7373;
    }
  }
`;
