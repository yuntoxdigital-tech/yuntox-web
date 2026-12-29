'use client';

import { useEffect, useState } from 'react';
import { toProtectionDraft } from '@/features/agreements/domain/protection-draft';
import type { Agreement } from '@/features/agreements/domain/types';
import type { FormMemory } from '@/features/simulator/components/loan-form';
import { type SharedEdit, sharedEditMemory } from './shared-edit-memory';

/** What the person has written in the three steps, from the version they started with. */
export function useSharedEdit(agreement: Agreement) {
  const [initial] = useState<SharedEdit>(
    () =>
      sharedEditMemory.read(agreement) ?? {
        original: agreement,
        counterpartyName: agreement.counterpartyName,
        values: null,
        quote: null,
        draft: toProtectionDraft(agreement),
      },
  );
  const [edit, setEdit] = useState(initial);
  // Nothing is remembered until something is written.
  useEffect(() => {
    if (edit !== initial) sharedEditMemory.save(edit);
  }, [edit, initial]);
  const [keep] = useState(
    () => (changes: Partial<SharedEdit>) => setEdit((current) => ({ ...current, ...changes })),
  );
  const [formMemory] = useState<FormMemory>(() => ({
    read: () => initial.values,
    // A changed field makes the last calculation obsolete.
    save: (values) => keep({ values, quote: null }),
  }));
  return { ...edit, keep, formMemory };
}
