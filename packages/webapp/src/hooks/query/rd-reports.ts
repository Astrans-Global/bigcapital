import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import useApiRequest from '../useRequest';
import { downloadFile } from '../useDownloadFile';

export function rdErrorText(error: any): string {
  const data = error?.response?.data;
  if (!data) return error?.message || 'Something went wrong.';
  if (typeof data === 'string') return data;
  if (typeof data.message === 'string') return data.message;
  if (Array.isArray(data.message)) return 'Check the values and try again.';
  return 'Something went wrong.';
}

async function readBlobError(error: any): Promise<string> {
  const data = error?.response?.data;
  if (data instanceof Blob) {
    try {
      const text = await data.text();
      const parsed = JSON.parse(text);
      if (typeof parsed?.message === 'string') return parsed.message;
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
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['rd-report'] });
    },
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
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['rd-report'] });
    },
  });
}

export function useRdTemplateReset() {
  const apiRequest = useApiRequest();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (kind: 'outlet' | 'breakdown') =>
      apiRequest.delete(`reports/rd-reports/template/${kind}`).then((res) => res.data),
    onSuccess: () => {
      client.invalidateQueries({ queryKey: ['rd-report'] });
    },
  });
}
