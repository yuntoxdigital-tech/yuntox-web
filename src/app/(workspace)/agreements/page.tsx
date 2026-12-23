import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AgreementList } from '@/features/agreements/components/agreement-list';
import { Spinner } from '@/shared/ui/spinner';

export const metadata: Metadata = { title: 'Mis acuerdos' };

const AgreementsPage = () => (
  <Suspense fallback={<Spinner />}>
    <AgreementList />
  </Suspense>
);

export default AgreementsPage;
