import React, { useState } from 'react';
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
import {
  FilterBar,
  MONTH_PATTERN,
  MonthField,
  Note,
  Stack,
  TableWrap,
  Warn,
  money,
  setEdit,
} from './rdReportUi';

export function RdCollection() {
  const [month, setMonth] = useState(moment().format('YYYY-MM'));
  const [applied, setApplied] = useState(month);
  const report = useRdReport('reports/rd-collection', { month: applied });
  const download = useRdDownload('reports/rd-collection');
  const save = useRdSave('reports/rd-collection/bank-labels');
  const [labelEdits, setLabelEdits] = useState<Record<number, string>>({});
  const inputsChanged = month !== applied;

  const data = report.data;

  return (
    <FinancialReportPage name="rd-collection">
      <DashboardPageContent>
        <Stack>
          <FilterBar>
            <FormGroup label="Month" inline>
              <MonthField value={month} onChange={setMonth} />
            </FormGroup>
            <Button
              intent={Intent.PRIMARY}
              disabled={!MONTH_PATTERN.test(month)}
              onClick={() => setApplied(month)}
            >
              Show
            </Button>
            <Button
              className={Classes.MINIMAL}
              icon="download"
              disabled={inputsChanged}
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
            {inputsChanged ? <Note>Press Show first.</Note> : null}
          </FilterBar>
          {report.isPending ? (
            <Note>Loading...</Note>
          ) : report.isPlaceholderData ? (
            <Note>Loading the new selection...</Note>
          ) : null}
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
                              value={labelEdits[bank.id] ?? (bank as any).shortName ?? ''}
                              onChange={(event) => {
                                const v = event.target.value;
                                setLabelEdits((c) =>
                                  setEdit(c, bank.id, v, (bank as any).shortName || ''),
                                );
                              }}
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
                  disabled={!Object.keys(labelEdits).length || report.isPlaceholderData}
                  onClick={() =>
                    save.mutate(
                      {
                        labels: Object.entries(labelEdits).map(([accountId, shortName]) => ({
                          accountId: Number(accountId),
                          shortName,
                        })),
                      },
                      {
                        onSuccess: () => {
                          setLabelEdits({});
                          AppToaster.show({ message: 'Bank names saved.', intent: Intent.SUCCESS });
                        },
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
