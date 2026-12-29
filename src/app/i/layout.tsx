import type { ReactNode } from 'react';
import { PublicShell } from '../_shell/public-shell';
import { Providers } from '../providers';

const SharedLinkLayout = ({ children }: { children: ReactNode }) => (
  <Providers>
    <PublicShell>
      {/* The padding inside the width, as in the header: both start at the same edge. */}
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">{children}</div>
    </PublicShell>
  </Providers>
);

export default SharedLinkLayout;
