'use client';

import { useRef, useState } from 'react';
import type { CreatorRole } from '@/features/agreements/domain/types';
import { readLoanDraft } from '@/features/simulator/data/loan-draft';
import type { FormMemory } from '@/features/simulator/components/loan-form';
import { type NewAgreementDraft, readNewAgreement, saveNewAgreement } from './new-agreement-memory';

/** The first step before saving: from the simulator, or as it was left in this tab. */
export function useNewAgreementDraft(requestedRole: CreatorRole | null, hasSimulation: boolean) {
  const [draft] = useState(() => (hasSimulation ? readLoanDraft() : null));
  const [remembered] = useState(() => {
    const stored = readNewAgreement();
    return stored && (!draft || stored.base === JSON.stringify(draft)) ? stored : null;
  });
  const [role, setRole] = useState<CreatorRole>(requestedRole ?? remembered?.role ?? 'lender');
  const [counterpartyName, setCounterpartyName] = useState(remembered?.counterpartyName ?? '');

  const memory = useRef<NewAgreementDraft>({
    base: draft ? JSON.stringify(draft) : (remembered?.base ?? ''),
    role,
    counterpartyName,
    values: remembered?.values ?? null,
  });
  const remember = (changes: Partial<NewAgreementDraft>) => {
    memory.current = { ...memory.current, ...changes };
    saveNewAgreement(memory.current);
  };
  const [formMemory] = useState<FormMemory>(() => ({
    read: () => memory.current.values,
    save: (values) => remember({ values }),
  }));

  return {
    draft,
    role,
    counterpartyName,
    formMemory,
    chooseRole: (chosen: CreatorRole) => {
      setRole(chosen);
      remember({ role: chosen });
    },
    writeName: (name: string) => {
      setCounterpartyName(name);
      remember({ counterpartyName: name });
    },
  };
}
