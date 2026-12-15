import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import useApiRequest from '../useRequest';
import { downloadFile } from '../useDownloadFile';

function flattenValidationMessages(input: any): string[] {
  if (input == null) return [];
  if (typeof input === 'string') return [input];
  if (Array.isArray(input)) return input.flatMap(flattenValidationMessages);
  if (typeof input === 'object') {
    const own = input.constraints ? Object.values(input.constraints).map(String) : [];
    return [...own, ...flattenValidationMessages(input.children)];
  }
  return [];
}

export function rdErrorText(error: any): string {
  const data = error?.response?.data;
  if (!data) return error?.message || 'Something went wrong.';
  if (typeof data === 'string') return data;
  if (typeof data.message === 'string') return data.message;
  if (Array.isArray(data.message)) {
    const lines = flattenValidationMessages(data.message);
    return lines.length ? Array.from(new Set(lines)).join(' ') : 'Check the values and try again.';
  }
  return 'Something went wrong.';
}

async function readBlobError(error: any): Promise<string> {
  const data = error?.response?.data;
  if (data instanceof Blob) {
    try {
      const text = await data.text();
      const parsed = JSON.parse(text);
      return rdErrorText({ response: { data: parsed } });
    } catch {
      return 'The file could not be downloaded.';
    }
  }
  return rdErrorText(error);
}

function filenameFromHeader(header: string | undefined, fallback: string) {
  const match = String(header || '').match(/filename="?([^";]+)"?/i);
  return match?.[1] || fallback;
}

export function useRdReport(path: string, params: Record<string, string>, enabled = true) {
  const apiRequest = useApiRequest();
  return useQuery({
    queryKey: ['rd-report', path, params],
    placeholderData: keepPreviousData,
    enabled,
    queryFn: () =>
      apiRequest
        .get(path, { params, headers: { Accept: 'application/json' } })
        .then((res) => res.data),
  });
}

export function useRdDownload(path: string) {
  const apiRequest = useApiRequest();
  return useMutation({
    mutationFn: async (params: Record<string, string>) => {
      try {
        const res = await apiRequest.get(path, {
          params: { ...params, format: 'xlsx' },
          headers: { Accept: 'application/xlsx' },
          responseType: 'blob',
        });
        downloadFile(
          res.data,
          filenameFromHeader(
            res.headers?.['content-disposition'],
            'report.xlsx',
          ),
        );
      } catch (error) {
        throw new Error(await readBlobError(error));
      }
    },
  });
}

export function useRdSave(path: string) {
  const apiRequest = useApiRequest();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: unknown) => apiRequest.put(path, body).then((res) => res.data),
    onSuccess: () => client.invalidateQueries({ queryKey: ['rd-report'] }),
  });
}

export function useRdTemplateUpload() {
  const apiRequest = useApiRequest();
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ kind, file }: { kind: 'outlet' | 'breakdown'; file: File }) => {
      const body = new FormData();
      body.append('file', file);
      return apiRequest
        .post('reports/rd-reports/template', body, { params: { kind } })
        .then((res) => res.data);
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ['rd-report'] }),
  });
}

export function useRdTemplateReset() {
  const apiRequest = useApiRequest();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (kind: 'outlet' | 'breakdown') =>
      apiRequest.delete(`reports/rd-reports/template/${kind}`).then((res) => res.data),
    onSuccess: () => client.invalidateQueries({ queryKey: ['rd-report'] }),
  });
}
