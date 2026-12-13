import React, { useEffect, useState } from 'react';
import moment from 'moment';
import { Button, Classes, FormGroup, HTMLSelect, Intent } from '@blueprintjs/core';
import { AppToaster, DashboardPageContent } from '@/components';
import { FinancialReportPage } from '../FinancialReportPage';
import {
  rdErrorText,
  useRdDownload,
  useRdReport,
  useRdSave,
  useRdTemplateReset,
  useRdTemplateUpload,
} from '@/hooks/query/rd-reports';
import {
  FilterBar,
  Note,
  Stack,
  TableWrap,
  TemplateButtons,
  Warn,
  money,
} from './rdReportUi';

export function RdBreakdown() {
  const [month, setMonth] = useState(moment().format('YYYY-MM'));
  const [applied, setApplied] = useState(month);
  const report = useRdReport('reports/rd-sales-breakdown', { month: applied });
  const download = useRdDownload('reports/rd-sales-breakdown');
  const savePicks = useRdSave('reports/rd-sales-breakdown/picks');
  const saveBuckets = useRdSave('reports/rd-sales-breakdown/buckets');
  const saveAreas = useRdSave('reports/rd-sales/area-settings');
  const upload = useRdTemplateUpload();
  const reset = useRdTemplateReset();
  const [picks, setPicks] = useState<Record<number, string>>({});
  const [buckets, setBuckets] = useState<Record<number, string>>({});
  const [titles, setTitles] = useState<Record<number, string>>({});

  const data = report.data;

  useEffect(() => {
    const nextPicks: Record<number, string> = {};
    (data?.grns || []).forEach((grn: { billId: number; areaId: number | null }) => {
      nextPicks[grn.billId] = grn.areaId ? String(grn.areaId) : '';
    });
    setPicks(nextPicks);
    const nextBuckets: Record<number, string> = {};
    (data?.subcategories || []).forEach((row: { id: number; savedBucket: string }) => {
      nextBuckets[row.id] = row.savedBucket || '';
    });
    setBuckets(nextBuckets);
    const nextTitles: Record<number, string> = {};
    (data?.areas || []).forEach((area: { id: number; blockTitle: string }) => {
      nextTitles[area.id] = area.blockTitle || '';
    });
    setTitles(nextTitles);
  }, [data]);

  return (
    <FinancialReportPage name="rd-sales-breakdown">
      <DashboardPageContent>
        <Stack>
          <FilterBar>
            <FormGroup label="Month">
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
              Download
            </Button>
          </FilterBar>
          <Note>
            Tick the GRNs that belong in each area. A GRN can be in one area only.
            Primary value includes VAT, the same way item costs are stored. Secondary
            sales are the RD Sales figures. Invoice count is the number of delivered
            invoices, and credit notes do not change that count.
          </Note>
          {report.isError ? <Warn>{rdErrorText(report.error)}</Warn> : null}
          {(data?.blockers || []).map((row: string) => (
            <Warn key={row}>{row}</Warn>
          ))}
          {(data?.warnings || []).map((row: string) => (
            <Warn key={row}>{row}</Warn>
          ))}
          {data?.noArea?.length ? (
            <Warn>
              Sales left out because the customer has no area:{' '}
              {data.noArea
                .map((row: { customerName: string; value: number }) => `${row.customerName} ${money(row.value)}`)
                .join(', ')}
            </Warn>
          ) : null}
          {data?.omitted?.length ? (
            <Warn>
              Secondary sales left out because the item is not on the outlet template:{' '}
              {data.omitted
                .map((row: { name: string; value: number }) => `${row.name} ${money(row.value)}`)
                .join(', ')}
            </Warn>
          ) : null}
          <div>
            <h3>GRNs</h3>
            <TableWrap>
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Vendor</th>
                    <th>Reference</th>
                    <th>Bill no.</th>
                    <th className="num">Stock total</th>
                    <th>Area</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.grns || []).map((grn: any) => (
                    <tr key={grn.billId}>
                      <td>{grn.billDate}</td>
                      <td>{grn.vendorName}</td>
                      <td>{grn.referenceNo}</td>
                      <td>{grn.billNumber}</td>
                      <td className="num">{money(grn.stockTotal)}</td>
                      <td>
                        <HTMLSelect
                          value={picks[grn.billId] || ''}
                          onChange={(event) =>
                            setPicks((current) => ({
                              ...current,
                              [grn.billId]: event.currentTarget.value,
                            }))
                          }
                        >
                          <option value="">Not included</option>
                          {(data?.areas || []).map((area: { id: number; name: string }) => (
                            <option key={area.id} value={area.id}>
                              {area.name}
                            </option>
                          ))}
                        </HTMLSelect>
                      </td>
                      <td>{grn.stale ? 'Date is outside this month' : ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
            <Button
              style={{ marginTop: 8 }}
              loading={savePicks.isPending}
              onClick={() =>
                savePicks.mutate(
                  {
                    picks: (data?.grns || []).map((grn: { billId: number }) => ({
                      billId: grn.billId,
                      areaId: picks[grn.billId] ? Number(picks[grn.billId]) : null,
                    })),
                  },
                  {
                    onSuccess: () =>
                      AppToaster.show({ message: 'GRN selection saved.', intent: Intent.SUCCESS }),
                    onError: (error) =>
                      AppToaster.show({ message: rdErrorText(error), intent: Intent.DANGER }),
                  },
                )
              }
            >
              Save GRN selection
            </Button>
          </div>
          <div>
            <h3>Area names on the breakdown</h3>
            <Note>
              Use this when the template title is spelled differently from the area, for example RATHNAPURA.
            </Note>
            <TableWrap>
              <table>
                <tbody>
                  {(data?.areas || []).map((area: { id: number; name: string }) => (
                    <tr key={area.id}>
                      <td>{area.name}</td>
                      <td>
                        <input
                          value={titles[area.id] || ''}
                          placeholder={area.name}
                          onChange={(event) =>
                            setTitles((current) => ({
                              ...current,
                              [area.id]: event.target.value,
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
              loading={saveAreas.isPending}
              onClick={() =>
                saveAreas.mutate(
                  {
                    areas: (data?.areas || []).map((area: any) => ({
                      areaId: area.id,
                      salesPersonName: area.salesPersonName,
                      distributorName: area.distributorName,
                      blockTitle: titles[area.id] || '',
                    })),
                  },
                  {
                    onSuccess: () =>
                      AppToaster.show({ message: 'Area titles saved.', intent: Intent.SUCCESS }),
                    onError: (error) =>
                      AppToaster.show({ message: rdErrorText(error), intent: Intent.DANGER }),
                  },
                )
              }
            >
              Save area titles
            </Button>
          </div>
          <div>
            <h3>Product groups</h3>
            <Note>
              Leave blank to use the subcategory name when it already matches. Set a group when the name is different.
            </Note>
            <TableWrap>
              <table>
                <tbody>
                  {(data?.subcategories || []).map((row: { id: number; name: string; bucket: string }) => (
                    <tr key={row.id}>
                      <td>{row.name}</td>
                      <td>{row.bucket && !buckets[row.id] ? `Matches ${row.bucket}` : ''}</td>
                      <td>
                        <HTMLSelect
                          value={buckets[row.id] || ''}
                          onChange={(event) =>
                            setBuckets((current) => ({
                              ...current,
                              [row.id]: event.currentTarget.value,
                            }))
                          }
                        >
                          <option value="">Use the name</option>
                          {(data?.buckets || []).map((bucket: string) => (
                            <option key={bucket} value={bucket}>
                              {bucket}
                            </option>
                          ))}
                        </HTMLSelect>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
            <Button
              style={{ marginTop: 8 }}
              loading={saveBuckets.isPending}
              onClick={() =>
                saveBuckets.mutate(
                  {
                    rows: (data?.subcategories || []).map((row: { id: number }) => ({
                      subcategoryId: row.id,
                      bucket: buckets[row.id] || '',
                    })),
                  },
                  {
                    onSuccess: () =>
                      AppToaster.show({ message: 'Product groups saved.', intent: Intent.SUCCESS }),
                    onError: (error) =>
                      AppToaster.show({ message: rdErrorText(error), intent: Intent.DANGER }),
                  },
                )
              }
            >
              Save product groups
            </Button>
          </div>
          <TemplateButtons
            kind="breakdown"
            busy={upload.isPending || reset.isPending}
            onUpload={(kind, file) =>
              upload.mutate(
                { kind, file },
                {
                  onSuccess: () =>
                    AppToaster.show({ message: 'Template replaced.', intent: Intent.SUCCESS }),
                  onError: (error) =>
                    AppToaster.show({ message: rdErrorText(error), intent: Intent.DANGER }),
                },
              )
            }
            onReset={(kind) =>
              reset.mutate(kind, {
                onSuccess: () =>
                  AppToaster.show({ message: 'Original template restored.', intent: Intent.SUCCESS }),
                onError: (error) =>
                  AppToaster.show({ message: rdErrorText(error), intent: Intent.DANGER }),
              })
            }
          />
        </Stack>
      </DashboardPageContent>
    </FinancialReportPage>
  );
}
