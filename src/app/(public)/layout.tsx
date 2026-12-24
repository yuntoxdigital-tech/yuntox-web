import type { ReactNode } from 'react';
import { PublicShell } from '../_shell/public-shell';
import { Toasts } from '../toasts';

const PublicLayout = ({ children }: { children: ReactNode }) => (
  <>
    <PublicShell>{children}</PublicShell>
    <Toasts />
  </>
);

export default PublicLayout;
