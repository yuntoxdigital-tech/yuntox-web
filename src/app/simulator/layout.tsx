import type { ReactNode } from 'react';
import { readAccount } from '@/server/session';
import { DraftOwner } from '@/shared/ui/draft-owner';
import { PublicShell } from '../_shell/public-shell';
import { WorkspaceShell } from '../_shell/workspace-shell';
import { Providers } from '../providers';

/** The simulator is open to everyone, and keeps the workspace navigation for signed-in people. */
export default async function SimulatorLayout({ children }: { children: ReactNode }) {
  const phone = await readAccount();
  return (
    <Providers>
      <DraftOwner account={phone ?? null} />
      {phone ? (
        <WorkspaceShell phone={phone}>{children}</WorkspaceShell>
      ) : (
        <PublicShell>
          <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">{children}</div>
        </PublicShell>
      )}
    </Providers>
  );
}
