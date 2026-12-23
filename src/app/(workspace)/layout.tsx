import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { readAccount } from '@/server/session';
import { ROUTES } from '@/shared/config/routes';
import { BrowserOnly } from '@/shared/ui/browser-only';
import { WorkspaceShell } from '../_shell/workspace-shell';
import { Providers } from '../providers';

export const metadata: Metadata = { robots: { index: false } };

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  const phone = await readAccount();
  if (!phone) redirect(ROUTES.login);
  return (
    <Providers>
      <WorkspaceShell phone={phone}>
        <BrowserOnly>{children}</BrowserOnly>
      </WorkspaceShell>
    </Providers>
  );
}
