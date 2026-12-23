import { LoaderCircle } from 'lucide-react';

export const Spinner = ({ label = 'Cargando…' }: { label?: string }) => (
  <div role="status" className="flex items-center justify-center gap-3 py-16 text-sm text-muted">
    <LoaderCircle aria-hidden className="size-5 animate-spin text-primary" />
    {label}
  </div>
);
