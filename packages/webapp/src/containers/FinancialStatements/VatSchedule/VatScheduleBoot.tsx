import React, { createContext, useContext } from 'react';
import {
  useVatScheduleReport,
  VatScheduleQuery,
} from '@/hooks/query/vat-schedule';

type UseVatScheduleResult = ReturnType<typeof useVatScheduleReport>;

interface VatScheduleContextValue {
  report: UseVatScheduleResult['data'];
  refetch: UseVatScheduleResult['refetch'];
  isLoading: boolean;
  isFetching: boolean;
  query: VatScheduleQuery;
}

const VatScheduleContext = createContext<VatScheduleContextValue | undefined>(
  undefined,
);

interface VatScheduleBootProps {
  query: VatScheduleQuery;
  children?: React.ReactNode;
}

export function VatScheduleBoot({ query, children }: VatScheduleBootProps) {
  const { data, refetch, isLoading, isFetching } = useVatScheduleReport(query, {
    placeholderData: (previous) => previous,
  });

  return (
    <VatScheduleContext.Provider
      value={{
        report: data,
        refetch,
        isLoading,
        isFetching,
        query,
      }}
    >
      {children}
    </VatScheduleContext.Provider>
  );
}

export function useVatScheduleContext(): VatScheduleContextValue {
  const ctx = useContext(VatScheduleContext);
  if (!ctx) {
    throw new Error('useVatScheduleContext must be used within VatScheduleBoot');
  }
  return ctx;
}
