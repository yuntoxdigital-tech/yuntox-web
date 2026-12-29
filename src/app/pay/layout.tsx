import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { PublicShell } from '../_shell/public-shell';
import { Providers } from '../providers';

/** The same for every link, so a preview reveals nothing. */
export const metadata: Metadata = {
  title: 'Pago de YUNTOX',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

const PayLayout = ({ children }: { children: ReactNode }) => (
  <Providers>
    <PublicShell>
      <div className="px-4 py-10 sm:px-6">{children}</div>
    </PublicShell>
  </Providers>
);

export default PayLayout;
