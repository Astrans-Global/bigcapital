import React, { useState } from 'react';
import { Alert, Intent } from '@blueprintjs/core';
import styled from 'styled-components';

export const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
export const RD_SKIP_VALUE = '__skip__';

export function setEdit(
  current: Record<number, string>,
  id: number,
  value: string,
  serverValue: string,
): Record<number, string> {
  const next = { ...current };
  if (value === serverValue) delete next[id];
  else next[id] = value;
  return next;
}

export function MonthField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <input
      type="month"
      value={value}
      placeholder="YYYY-MM"
      pattern="\d{4}-(0[1-9]|1[0-2])"
      title="Use YYYY-MM, for example 2026-12"
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

export const FilterBar = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: flex-end;
  margin-bottom: 16px;
`;

export const Stack = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

export const Note = styled.p`
  margin: 0;
  color: var(--color-text-secondary, #5c7080);
  font-size: 13px;
`;

export const Warn = styled.div`
  background: #fdecda;
  color: #342515;
  padding: 8px 12px;
  border-radius: 2px;
  font-size: 13px;

  .bp4-dark & {
    background: rgba(200, 118, 25, 0.2);
    color: rgba(255, 255, 255, 0.85);
  }
`;

export const TableWrap = styled.div`
  overflow: auto;
  max-width: 100%;

  table {
    border-collapse: collapse;
    font-size: 13px;
    min-width: 100%;
  }

  th,
  td {
    border-bottom: 1px solid rgba(16, 22, 26, 0.15);
    padding: 6px 8px;
    text-align: left;
    white-space: nowrap;
  }

  td.num,
  th.num {
    text-align: right;
  }
`;

export function money(value: number | undefined) {
  return Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function TemplateButtons({
  kind,
  onUpload,
  onReset,
  busy,
}: {
  kind: 'outlet' | 'breakdown';
  onUpload: (kind: 'outlet' | 'breakdown', file: File) => void;
  onReset: (kind: 'outlet' | 'breakdown') => void;
  busy: boolean;
}) {
  const [confirmReset, setConfirmReset] = useState(false);
  return (
    <FilterBar>
      <label>
        Replace template
        <input
          type="file"
          accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          disabled={busy}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) onUpload(kind, file);
            event.target.value = '';
          }}
        />
      </label>
      <button type="button" disabled={busy} onClick={() => setConfirmReset(true)}>
        Use original template
      </button>
      <Alert
        cancelButtonText="Cancel"
        confirmButtonText="Use original template"
        icon="warning-sign"
        intent={Intent.DANGER}
        isOpen={confirmReset}
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          setConfirmReset(false);
          onReset(kind);
        }}
      >
        <p>Your uploaded template will be removed and the original one will be used again.</p>
      </Alert>
    </FilterBar>
  );
}
