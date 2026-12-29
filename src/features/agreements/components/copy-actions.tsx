'use client';

import { Copy } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/shared/ui/button';

interface CopyAction {
  label: string;
  text: string;
  done: string;
  /** After it was really copied. */
  onDone?: () => void;
}

/** Answers next to the buttons, because a toast would close the dialog that contains them. */
export function CopyActions({ actions }: { actions: readonly CopyAction[] }) {
  const [result, setResult] = useState('');
  const copy = async ({ text, done, onDone }: CopyAction) => {
    setResult('');
    try {
      await navigator.clipboard.writeText(text);
      setResult(done);
      onDone?.();
    } catch {
      setResult('El navegador no permitió copiar. Selecciona el texto y cópialo.');
    }
  };
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-3">
        {actions.map((action) => (
          <Button key={action.label} variant="secondary" icon={Copy} onClick={() => void copy(action)}>
            {action.label}
          </Button>
        ))}
      </div>
      <p role="status" className="text-sm font-semibold text-muted">
        {result}
      </p>
    </div>
  );
}
