'use client';

import { ErrorScreen, type ErrorScreenProps } from '@/shared/ui/error-screen';

const ErrorPage = (props: ErrorScreenProps) => (
  <main id="content" className="px-4">
    <ErrorScreen {...props} />
  </main>
);

export default ErrorPage;
