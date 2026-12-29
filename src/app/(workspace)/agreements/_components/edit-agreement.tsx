'use client';

import { useState } from 'react';
import type { Agreement } from '@/features/agreements/domain/types';
import { EditShared } from './edit-shared';
import { EditUnshared } from './edit-unshared';
import { sharedEditMemory } from './shared-edit-memory';

export function EditAgreement({ agreement }: { agreement: Agreement }) {
  // Decided once per opening: saving or sharing must not swap the screen under the person.
  const [opened, setOpened] = useState(() => ({ isUnshared: agreement.status === 'draft', times: 0 }));
  const restart = () => {
    sharedEditMemory.forget(agreement);
    // The new attempt starts at the first step, not at the one the address still names.
    window.history.replaceState(null, '', window.location.pathname);
    setOpened({ isUnshared: agreement.status === 'draft', times: opened.times + 1 });
  };
  const Editor = opened.isUnshared ? EditUnshared : EditShared;
  return <Editor key={opened.times} agreement={agreement} onRestart={restart} />;
}
