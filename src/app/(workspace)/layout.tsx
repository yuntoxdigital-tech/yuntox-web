import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { ConsentGate } from '@/features/legal/components/consent-gate';
import { readAccount } from '@/server/session';
import { ROUTES } from '@/shared/config/routes';
import { DraftOwner } from '@/shared/ui/draft-owner';
import { WorkspaceShell } from '../_shell/workspace-shell';
import { Providers } from '../providers';

export const metadata: Metadata = { robots: { index: false } };

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  const phone = await readAccount();
  if (!phone) redirect(ROUTES.login);
  return (
    <Providers>
      <DraftOwner account={phone} />
      <WorkspaceShell phone={phone}>
        <ConsentGate>{children}</ConsentGate>
      </WorkspaceShell>
    </Providers>
  );
}
