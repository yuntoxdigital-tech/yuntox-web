'use client';

import { LateFeeFields } from './late-fee-fields';
import { OrdinaryInterestFields } from './ordinary-interest-fields';
import { useLiveEstimate } from './use-live-estimate';

export function InterestFields() {
  const estimate = useLiveEstimate();
  return (
    <>
      <OrdinaryInterestFields estimate={estimate} />
      <LateFeeFields estimate={estimate} />
    </>
  );
}
