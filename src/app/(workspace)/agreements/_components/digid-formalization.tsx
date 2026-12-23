'use client';

import { Formalization } from '@/features/agreements/components/formalization';
import type { Agreement } from '@/features/agreements/domain/types';
import { DigidSignatures } from './digid-signatures';

export const DigidFormalization = ({ agreement }: { agreement: Agreement }) => (
  <Formalization agreement={agreement} SignatureStep={DigidSignatures} />
);
