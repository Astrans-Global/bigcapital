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
  RD_SKIP_VALUE,
  Stack,
  TableWrap,
  TemplateButtons,
  Warn,
  money,
  setEdit,
} from './rdReportUi';

export function RdSales() {
  const [month, setMonth] = useState(moment().format('YYYY-MM'));
  const [areaId, setAreaId] = useState('all');
  const [applied, setApplied] = useState({ month, areaId });
  const report = useRdReport('reports/rd-sales', applied);
  const download = useRdDownload('reports/rd-sales');
  const saveMaps = useRdSave('reports/rd-sales/item-maps');
  const saveAreas = useRdSave('reports/rd-sales/area-settings');
  const upload = useRdTemplateUpload();
  const reset = useRdTemplateReset();
  const [matchEdits, setMatchEdits] = useState<Record<number, string>>({});
  const [nameEdits, setNameEdits] = useState<
    Record<string, { salesPerson?: string; distributor?: string }>
  >({});

  const data = report.data;
  const selected = (data?.areas || []).find(
    (area: { id: number }) => String(area.id) === applied.areaId,
  );
  const serverMatch = (item: any) =>
    item.matchSource === 'saved'
      ? item.templateRowKey || ''
      : item.matchSource === 'skipped'
        ? RD_SKIP_VALUE
        : '';
  const salesPerson = nameEdits[applied.areaId]?.salesPerson ?? selected?.salesPersonName ?? '';
  const distributor = nameEdits[applied.areaId]?.distributor ?? selected?.distributorName ?? '';
  const inputsChanged = month !== applied.month || areaId !== applied.areaId;

  return (
    <FinancialReportPage name="rd-sales">
      <DashboardPageContent>
        <Stack>
          <FilterBar>
            <FormGroup label="Month">
              <MonthField value={month} onChange={setMonth} />
            </FormGroup>
            <FormGroup label="Area">
              <HTMLSelect value={areaId} onChange={(event) => setAreaId(event.currentTarget.value)}>
                <option value="all">All areas</option>
                {(data?.areas || []).map((area: { id: number; name: string }) => (
                  <option key={area.id} value={area.id}>
                    {area.name}
                  </option>
                ))}
              </HTMLSelect>
            </FormGroup>
            <Button
              intent={Intent.PRIMARY}
              disabled={!MONTH_PATTERN.test(month)}
              onClick={() => setApplied({ month, areaId })}
            >
              Show
            </Button>
            <Button
              className={Classes.MINIMAL}
              icon="download"
              disabled={inputsChanged}
              loading={download.isPending}
              onClick={() =>
                download.mutate(applied, {
                  onError: (error) =>
                    AppToaster.show({ message: error.message, intent: Intent.DANGER }),
                })
              }
            >
              Download
            </Button>
            {inputsChanged ? <Note>Press Show first.</Note> : null}
          </FilterBar>
          <Note>
            Several invoices for one customer go in the same column. Value is the line
            amount after the line discount, plus that invoice’s VAT. A header discount
            on the invoice is not taken off. Items left unmatched are left out of the Excel.
            Litres are quantity times the pack size on the template.
          </Note>
          {report.isPending ? (
            <Note>Loading...</Note>
          ) : report.isPlaceholderData ? (
            <Note>Loading the new selection...</Note>
          ) : null}
          {report.isError ? <Warn>{rdErrorText(report.error)}</Warn> : null}
          {data?.templateWarning ? <Warn>{data.templateWarning}</Warn> : null}
          {(data?.warnings || []).map((warning: string) => (
            <Warn key={warning}>{warning}</Warn>
          ))}
          {data?.noArea?.length ? (
            <Warn>
              Left out because the customer has no area:{' '}
              {data.noArea
                .map((row: { customerName: string; value: number }) => `${row.customerName} ${money(row.value)}`)
                .join(', ')}
            </Warn>
          ) : null}
          {selected ? (
            <FilterBar>
              <FormGroup label="Sales person">
                <input
                  value={salesPerson}
                  onChange={(event) => {
                    const v = event.target.value;
                    setNameEdits((c) => ({
                      ...c,
                      [applied.areaId]: { ...c[applied.areaId], salesPerson: v },
                    }));
                  }}
                />
              </FormGroup>
              <FormGroup label="Distributor">
                <input
                  value={distributor}
                  placeholder={data.organizationName}
                  onChange={(event) => {
                    const v = event.target.value;
                    setNameEdits((c) => ({
                      ...c,
                      [applied.areaId]: { ...c[applied.areaId], distributor: v },
                    }));
                  }}
                />
              </FormGroup>
              <Button
                loading={saveAreas.isPending}
                onClick={() =>
                  saveAreas.mutate(
                    {
                      areas: [
                        {
                          areaId: selected.id,
                          salesPersonName: salesPerson,
                          distributorName: distributor,
                          blockTitle: selected.blockTitle,
                        },
                      ],
                    },
                    {
                      onSuccess: () => {
                        setNameEdits((c) => {
                          const n = { ...c };
                          delete n[applied.areaId];
                          return n;
                        });
                        AppToaster.show({ message: 'Names saved.', intent: Intent.SUCCESS });
                      },
                      onError: (error) =>
                        AppToaster.show({ message: rdErrorText(error), intent: Intent.DANGER }),
                    },
                  )
                }
              >
                Save names
              </Button>
            </FilterBar>
          ) : (
            <Note>Choose one area to set the sales person and distributor name. All areas downloads a zip.</Note>
          )}
          <div>
            <h3>Match items to the template</h3>
            <TableWrap>
              <table>
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Code</th>
                    <th className="num">Qty</th>
                    <th className="num">Value</th>
                    <th>Template row</th>
                    <th>Matched to</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.items || []).map((item: any) => (
                    <tr key={item.itemId}>
                      <td>{item.name}</td>
                      <td>{item.code}</td>
                      <td className="num">{item.qty}</td>
                      <td className="num">{money(item.value)}</td>
                      <td>
                        <HTMLSelect
                          value={matchEdits[item.itemId] ?? serverMatch(item)}
                          onChange={(event) => {
                            const value = event.currentTarget.value;
                            setMatchEdits((current) =>
                              setEdit(current, item.itemId, value, serverMatch(item)),
                            );
                          }}
                        >
                          <option value="">Automatic (by code or name)</option>
                          <option value={RD_SKIP_VALUE}>Skip this item</option>
                          {(data?.templateRows || []).map((row: any) => (
                            <option key={row.key} value={row.key}>
                              {row.partNo ? `${row.partNo} - ` : ''}
                              {row.description}
                            </option>
                          ))}
                        </HTMLSelect>
                      </td>
                      <td>
                        {item.matchSource === 'skipped'
                          ? 'Skipped'
                          : item.templateLabel || 'Not on the template'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
            <Button
              style={{ marginTop: 8 }}
              loading={saveMaps.isPending}
              disabled={!Object.keys(matchEdits).length || report.isPlaceholderData}
              onClick={() =>
                saveMaps.mutate(
                  {
                    maps: Object.entries(matchEdits).map(([itemId, value]) => ({
                      itemId: Number(itemId),
                      templateRowKey: value && value !== RD_SKIP_VALUE ? value : null,
                      skipped: value === RD_SKIP_VALUE,
                    })),
                  },
                  {
                    onSuccess: () => {
                      setMatchEdits({});
                      AppToaster.show({ message: 'Item matches saved.', intent: Intent.SUCCESS });
                    },
                    onError: (error) =>
                      AppToaster.show({ message: rdErrorText(error), intent: Intent.DANGER }),
                  },
                )
              }
            >
              Save matches
            </Button>
          </div>
          {data?.omitted?.length ? (
            <Warn>
              Left out of the Excel ({data.omitted.length} item
              {data.omitted.length === 1 ? '' : 's'}):{' '}
              {data.omitted
                .map((row: { name: string; value: number }) => `${row.name} ${money(row.value)}`)
                .join(', ')}
            </Warn>
          ) : null}
          <TemplateButtons
            kind="outlet"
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
