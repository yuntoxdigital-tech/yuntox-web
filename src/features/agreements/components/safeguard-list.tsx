import { ShieldCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { SAFEGUARDS, type SafeguardId } from '../domain/safeguards';

interface SafeguardListProps {
  safeguards: readonly SafeguardId[];
  renderStatus?: (id: SafeguardId) => ReactNode;
}

export const SafeguardList = ({ safeguards, renderStatus }: SafeguardListProps) =>
  safeguards.length === 0 ? (
    <p className="text-sm text-muted">Sin respaldos adicionales.</p>
  ) : (
    <ul className="divide-y divide-line">
      {safeguards.map((id) => (
        <li key={id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
          <ShieldCheck aria-hidden className="size-5 shrink-0 text-primary" />
          <span className="flex-1 font-semibold">{SAFEGUARDS[id].label}</span>
          {renderStatus?.(id)}
        </li>
      ))}
    </ul>
  );
