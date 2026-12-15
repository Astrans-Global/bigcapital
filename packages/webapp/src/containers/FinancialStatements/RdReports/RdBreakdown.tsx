import React, { useState } from 'react';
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
  MONTH_PATTERN,
  MonthField,
  Note,
  Stack,
  TableWrap,
  TemplateButtons,
  Warn,
  money,
  setEdit,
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
  const [pickEdits, setPickEdits] = useState<Record<number, string>>({});
  const [bucketEdits, setBucketEdits] = useState<Record<number, string>>({});
  const [titleEdits, setTitleEdits] = useState<Record<number, string>>({});
  const serverPick = (grn: any) => (grn.areaId ? String(grn.areaId) : '');
  const inputsChanged = month !== applied;

  const data = report.data;

  return (
    <FinancialReportPage name="rd-sales-breakdown">
      <DashboardPageContent>
        <Stack>
          <FilterBar>
            <FormGroup label="Month">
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
              Download
            </Button>
            {inputsChanged ? <Note>Press Show first.</Note> : null}
          </FilterBar>
          {report.isPending ? (
            <Note>Loading...</Note>
          ) : report.isPlaceholderData ? (
            <Note>Loading the new selection...</Note>
          ) : null}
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
                          value={pickEdits[grn.billId] ?? serverPick(grn)}
                          onChange={(event) => {
                            const v = event.currentTarget.value;
                            setPickEdits((c) => setEdit(c, grn.billId, v, serverPick(grn)));
                          }}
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
              disabled={!Object.keys(pickEdits).length || report.isPlaceholderData}
              onClick={() =>
                savePicks.mutate(
                  {
                    picks: Object.entries(pickEdits).map(([billId, v]) => ({
                      billId: Number(billId),
                      areaId: v ? Number(v) : null,
                    })),
                  },
                  {
                    onSuccess: () => {
                      setPickEdits({});
                      AppToaster.show({ message: 'GRN selection saved.', intent: Intent.SUCCESS });
                    },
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
                          value={titleEdits[area.id] ?? (area as any).blockTitle ?? ''}
                          placeholder={area.name}
                          onChange={(event) => {
                            const v = event.target.value;
                            setTitleEdits((c) =>
                              setEdit(c, area.id, v, (area as any).blockTitle || ''),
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
              loading={saveAreas.isPending}
              disabled={!Object.keys(titleEdits).length || report.isPlaceholderData}
              onClick={() =>
                saveAreas.mutate(
                  {
                    areas: (data?.areas || [])
                      .filter((area: any) => area.id in titleEdits)
                      .map((area: any) => ({
                        areaId: area.id,
                        salesPersonName: area.salesPersonName,
                        distributorName: area.distributorName,
                        blockTitle: titleEdits[area.id] || '',
                      })),
                  },
                  {
                    onSuccess: () => {
                      setTitleEdits({});
                      AppToaster.show({ message: 'Area titles saved.', intent: Intent.SUCCESS });
                    },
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
                      <td>
                        {row.bucket && !(bucketEdits[row.id] ?? (row as any).savedBucket)
                          ? `Matches ${row.bucket}`
                          : ''}
                      </td>
                      <td>
                        <HTMLSelect
                          value={bucketEdits[row.id] ?? (row as any).savedBucket ?? ''}
                          onChange={(event) => {
                            const v = event.currentTarget.value;
                            setBucketEdits((c) =>
                              setEdit(c, row.id, v, (row as any).savedBucket || ''),
                            );
                          }}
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
              disabled={!Object.keys(bucketEdits).length || report.isPlaceholderData}
              onClick={() =>
                saveBuckets.mutate(
                  {
                    rows: Object.entries(bucketEdits).map(([id, v]) => ({
                      subcategoryId: Number(id),
                      bucket: v,
                    })),
                  },
                  {
                    onSuccess: () => {
                      setBucketEdits({});
                      AppToaster.show({ message: 'Product groups saved.', intent: Intent.SUCCESS });
                    },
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
