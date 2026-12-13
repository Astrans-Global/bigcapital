import React, { useEffect, useState } from 'react';
import moment from 'moment';
import { Button, Classes, FormGroup, Intent } from '@blueprintjs/core';
import { AppToaster, DashboardPageContent } from '@/components';
import { FinancialReportPage } from '../FinancialReportPage';
import {
  rdErrorText,
  useRdDownload,
  useRdReport,
  useRdSave,
} from '@/hooks/query/rd-reports';
import { FilterBar, Note, Stack, TableWrap, Warn, money } from './rdReportUi';

export function RdCollection() {
  const [month, setMonth] = useState(moment().format('YYYY-MM'));
  const [applied, setApplied] = useState(month);
  const report = useRdReport('reports/rd-collection', { month: applied });
  const download = useRdDownload('reports/rd-collection');
  const save = useRdSave('reports/rd-collection/bank-labels');
  const [labels, setLabels] = useState<Record<number, string>>({});

  useEffect(() => {
    const next: Record<number, string> = {};
    (report.data?.banks || []).forEach((bank: { id: number; shortName: string }) => {
      next[bank.id] = bank.shortName || '';
    });
    setLabels(next);
  }, [report.data]);

  const data = report.data;

  return (
    <FinancialReportPage name="rd-collection">
      <DashboardPageContent>
        <Stack>
          <FilterBar>
            <FormGroup label="Month" inline>
              <input
                type="month"
                value={month}
                onChange={(event) => setMonth(event.target.value)}
              />
            </FormGroup>
            <Button intent={Intent.PRIMARY} onClick={() => setApplied(month)}>
              Show
            </Button>
            <Button
              className={Classes.MINIMAL}
              icon="download"
              loading={download.isPending}
              onClick={() =>
                download.mutate(
                  { month: applied },
                  {
                    onError: (error) =>
                      AppToaster.show({ message: error.message, intent: Intent.DANGER }),
                  },
                )
              }
            >
              Download Excel
            </Button>
          </FilterBar>
          {report.isError ? <Warn>{rdErrorText(report.error)}</Warn> : null}
          {data ? (
            <>
              <Note>{data.note}</Note>
              <TableWrap>
                <table>
                  <thead>
                    <tr>
                      <th>Bank</th>
                      {data.areas.map((area: { id: number; name: string }) => (
                        <th key={area.id} className="num">
                          {area.name}
                        </th>
                      ))}
                      <th className="num">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.rows.map((row: any) => (
                      <tr key={row.accountId}>
                        <td>{row.name}</td>
                        {row.byArea.map((cell: { areaId: number; amount: number }) => (
                          <td key={cell.areaId} className="num">
                            {money(cell.amount)}
                          </td>
                        ))}
                        <td className="num">{money(row.total)}</td>
                      </tr>
                    ))}
                    <tr>
                      <td>Total</td>
                      {data.areaTotals.map((area: { areaId: number; total: number }) => (
                        <td key={area.areaId} className="num">
                          {money(area.total)}
                        </td>
                      ))}
                      <td className="num">{money(data.grandTotal)}</td>
                    </tr>
                  </tbody>
                </table>
              </TableWrap>
              {data.noArea?.length ? (
                <Warn>
                  Left out because the customer has no area:{' '}
                  {data.noArea
                    .map(
                      (row: { customerName: string; amount: number }) =>
                        `${row.customerName} ${money(row.amount)}`,
                    )
                    .join(', ')}
                </Warn>
              ) : null}
              {data.unallocated?.length ? (
                <Warn>
                  Reached the bank but was not applied to an invoice:{' '}
                  {data.unallocated
                    .map(
                      (row: { reference: string; amount: number }) =>
                        `${row.reference} ${money(row.amount)}`,
                    )
                    .join(', ')}
                </Warn>
              ) : null}
              <div>
                <h3>Bank short names</h3>
                <Note>Shown on the Excel. Leave blank to use the account name.</Note>
                <TableWrap>
                  <table>
                    <tbody>
                      {(data.banks || []).map((bank: { id: number; name: string }) => (
                        <tr key={bank.id}>
                          <td>{bank.name}</td>
                          <td>
                            <input
                              value={labels[bank.id] || ''}
                              onChange={(event) =>
                                setLabels((current) => ({
                                  ...current,
                                  [bank.id]: event.target.value,
                                }))
                              }
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TableWrap>
                <Button
                  style={{ marginTop: 8 }}
                  loading={save.isPending}
                  onClick={() =>
                    save.mutate(
                      {
                        labels: Object.entries(labels).map(([accountId, shortName]) => ({
                          accountId: Number(accountId),
                          shortName,
                        })),
                      },
                      {
                        onSuccess: () =>
                          AppToaster.show({ message: 'Bank names saved.', intent: Intent.SUCCESS }),
                        onError: (error) =>
                          AppToaster.show({ message: rdErrorText(error), intent: Intent.DANGER }),
                      },
                    )
                  }
                >
                  Save bank names
                </Button>
              </div>
            </>
          ) : null}
        </Stack>
      </DashboardPageContent>
    </FinancialReportPage>
  );
}
