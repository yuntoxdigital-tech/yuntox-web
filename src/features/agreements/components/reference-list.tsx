import type { PersonalReference } from '../domain/documents';
import { formatPhone } from '@/shared/lib/phone';

export const ReferenceList = ({ references }: { references: readonly PersonalReference[] }) => (
  <ul className="space-y-2">
    {references.map(({ name, relation, whatsapp }) => (
      <li key={whatsapp} className="rounded-control bg-field p-3 text-sm wrap-anywhere">
        <p className="font-semibold">{name}</p>
        <p className="text-muted">
          {relation} · WhatsApp {formatPhone(whatsapp)}
        </p>
      </li>
    ))}
  </ul>
);
