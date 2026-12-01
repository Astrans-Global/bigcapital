import {
  useMutation,
  useQuery,
  UseMutationOptions,
  UseQueryOptions,
} from '@tanstack/react-query';
import useApiRequest from '../../useRequest';
import { financialReportsKeys } from '../FinancialReports/query-keys';
import { downloadFile } from '../../useDownloadFile';

export type VatScheduleQuery = {
  fromDate: string;
  toDate: string;
  periodKind?: 'monthly' | 'quarterly';
  ramisSchedule?: 's01' | 's02' | 's04';
};

export function useVatScheduleReport(
  query: VatScheduleQuery,
  props?: Omit<UseQueryOptions<any, Error>, 'queryKey' | 'queryFn'>,
) {
  const apiRequest = useApiRequest();
  return useQuery({
    ...props,
    queryKey: financialReportsKeys.vatSchedule(query),
    queryFn: () =>
      apiRequest
        .get('reports/vat-schedule', {
          params: query,
          headers: { Accept: 'application/json' },
        })
        .then((res) => res.data),
  });
}

function filenameFromHeader(header: string | undefined, fallback: string) {
  const match = String(header || '').match(/filename=([^;]+)/i);
  if (!match) {
    return fallback;
  }
  return match[1].replace(/["']/g, '').trim() || fallback;
}

function useVatScheduleExport(
  query: VatScheduleQuery,
  accept: string,
  fallbackFilename: string,
  args?: Omit<UseMutationOptions<void, Error, void>, 'mutationFn'>,
) {
  const apiRequest = useApiRequest();
  return useMutation({
    ...args,
    mutationFn: () =>
      apiRequest
        .get('reports/vat-schedule', {
          params: query,
          headers: { Accept: accept },
          responseType: 'blob',
        })
        .then((res) =>
          downloadFile(
            res.data,
            filenameFromHeader(
              res.headers?.['content-disposition'],
              fallbackFilename,
            ),
          ),
        ),
  });
}

export function useVatScheduleXlsx(query: VatScheduleQuery) {
  return useVatScheduleExport(
    query,
    'application/xlsx',
    'vat-schedule.xlsx',
  );
}

export function useVatScheduleRamisCsv(
  query: VatScheduleQuery,
  schedule: 's01' | 's02' | 's04',
) {
  return useVatScheduleExport(
    { ...query, ramisSchedule: schedule },
    'application/csv',
    `VAT_SCHEDULE_${schedule.toUpperCase()}.csv`,
  );
}
