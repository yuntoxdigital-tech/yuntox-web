'use client';

import { Copy } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/shared/ui/button';

/** Answers next to the button, because a toast would close the dialog that contains it. */
export function CopyMessageButton({ message }: { message: string }) {
  const [result, setResult] = useState('');
  const copy = async () => {
    setResult('');
    try {
      await navigator.clipboard.writeText(message);
      setResult('Mensaje copiado.');
    } catch {
      setResult('El navegador no permitió copiar el mensaje.');
    }
  };
  return (
    <div className="flex flex-wrap items-center justify-end gap-3">
      <p role="status" className="text-sm font-semibold text-muted">
        {result}
      </p>
      <Button variant="secondary" icon={Copy} onClick={() => void copy()}>
        Copiar mensaje
      </Button>
    </div>
  );
}
