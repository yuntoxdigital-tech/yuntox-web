import { LoaderCircle } from 'lucide-react';

export const Spinner = () => (
  <div role="status" className="flex items-center justify-center gap-3 py-16 text-sm text-muted">
    <LoaderCircle aria-hidden className="size-5 animate-spin text-primary" />
    Cargando…
  </div>
);
