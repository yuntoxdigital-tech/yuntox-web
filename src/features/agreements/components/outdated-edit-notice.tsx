'use client';

import { useEffect, useRef } from 'react';
import { Button } from '@/shared/ui/button';
import { Notice } from '@/shared/ui/notice';

/** Shown by every editor, which saves over the version it was opened with and no other. */
export function OutdatedEditNotice({ onRestart }: { onRestart: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  // It can appear far above the button that was pressed.
  useEffect(() => {
    box.current?.focus({ preventScroll: true });
    box.current?.scrollIntoView({ block: 'center' });
  }, []);
  return (
    <div ref={box} tabIndex={-1} role="group" aria-label="Aviso de cambios" className="mb-6 space-y-3">
      <Notice tone="warning">Este acuerdo cambió mientras lo editabas.</Notice>
      <Button variant="secondary" onClick={onRestart}>
        Ver la versión nueva
      </Button>
    </div>
  );
}
