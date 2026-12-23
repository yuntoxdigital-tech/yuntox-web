'use client';

import { Button } from '@/shared/ui/button';
import { Notice } from '@/shared/ui/notice';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main id="content" className="mx-auto max-w-lg space-y-5 px-4 py-20 text-center">
      <Notice tone="error">Algo salió mal al mostrar esta página.</Notice>
      <Button onClick={reset}>Intentar de nuevo</Button>
    </main>
  );
}
