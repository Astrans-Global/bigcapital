// @ts-nocheck
import React from 'react';
import styled from 'styled-components';
import { FormGroup } from '@blueprintjs/core';
import { useFormikContext } from 'formik';
import intl from 'react-intl-universal';

/**
 * Invoice number field of the invoice form.
 *
 * Read-only. A new order shows a hint until save, then `PN-0001`.
 * The real per-area number (`YYMMM_ASTRANSQQ_XXXXX`) replaces that
 * once the order reaches "Invoiced" (or "Delivered", if "Invoiced"
 * was skipped). See docs/ops/PHASE1.md ("Invoice numbers").
 */
export function InvoiceFormInvoiceNumberField() {
  const { values } = useFormikContext();

  return (
    <NumberFormGroup label={intl.get('invoice_no')} inline={true}>
      {values.invoice_no ? (
        <StaticValue>{values.invoice_no}</StaticValue>
      ) : (
        <MutedHint>
          {intl.get('invoice_no_pending_hint') ||
            'A pending number such as PN-0001 is assigned when you save'}
        </MutedHint>
      )}
    </NumberFormGroup>
  );
}
InvoiceFormInvoiceNumberField.displayName = 'InvoiceFormInvoiceNumberField';

const NumberFormGroup = styled(FormGroup)`
  &.bp4-inline {
    align-items: center;
  }

  .bp4-form-content {
    display: flex;
    align-items: center;
    min-height: 30px;
  }
`;

const StaticValue = styled.span`
  display: inline-flex;
  align-items: center;
  font-size: 13px;
  line-height: 30px;
  color: var(--x-color-text, #1c2126);

  .bp4-dark & {
    --x-color-text: var(--color-light-gray4);
  }
`;

const MutedHint = styled.span`
  display: inline-flex;
  align-items: center;
  font-size: 12px;
  line-height: 30px;
  font-style: italic;
  color: var(--x-color-muted, #9ca7b3);

  .bp4-dark & {
    --x-color-muted: var(--color-gray1);
  }
`;
