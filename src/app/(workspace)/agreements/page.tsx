import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AgreementList } from '@/features/agreements/components/agreement-list';
import { PageLoader } from '@/shared/ui/page-loader';

export const metadata: Metadata = { title: 'Mis acuerdos' };

const AgreementsPage = () => (
  <Suspense fallback={<PageLoader />}>
    <AgreementList />
  </Suspense>
);

export default AgreementsPage;
