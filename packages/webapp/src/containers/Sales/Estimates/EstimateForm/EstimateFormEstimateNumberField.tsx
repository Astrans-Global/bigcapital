// @ts-nocheck
import React from 'react';
import { FFormGroup, FInputGroup } from '@/components';
import intl from 'react-intl-universal';

/**
 * Read-only. A new estimate shows the next `EST-00001` number.
 * The server assigns that number when the estimate is saved.
 */
export function EstimateFormEstimateNumberField() {
  return (
    <FFormGroup
      name={'estimate_number'}
      label={intl.get('estimate')}
      inline={true}
    >
      <FInputGroup name={'estimate_number'} minimal={true} disabled />
    </FFormGroup>
  );
}

EstimateFormEstimateNumberField.displayName = 'EstimateFormEstimateNumberField';
