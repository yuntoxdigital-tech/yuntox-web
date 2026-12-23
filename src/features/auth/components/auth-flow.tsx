'use client';

import { createContext, use, useMemo, useState, type ReactNode } from 'react';
import type { CodeChallenge, RecoveryGrant } from '../domain/types';

interface AuthFlow {
  registration: CodeChallenge | null;
  recovery: CodeChallenge | null;
  grant: RecoveryGrant | null;
  update: (changes: Partial<Omit<AuthFlow, 'update'>>) => void;
}

const AuthFlowContext = createContext<AuthFlow | null>(null);

/** Steps share the pending code in memory, so neither phones nor tokens appear in the address bar. */
export function AuthFlowProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Omit<AuthFlow, 'update'>>({
    registration: null,
    recovery: null,
    grant: null,
  });
  const flow = useMemo<AuthFlow>(
    () => ({ ...state, update: (changes) => setState((current) => ({ ...current, ...changes })) }),
    [state],
  );
  return <AuthFlowContext value={flow}>{children}</AuthFlowContext>;
}

export function useAuthFlow(): AuthFlow {
  const flow = use(AuthFlowContext);
  if (!flow) throw new Error('useAuthFlow needs an AuthFlowProvider.');
  return flow;
}
