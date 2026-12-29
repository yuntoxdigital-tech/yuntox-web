import { CircleCheck, CircleX, Clock, Hourglass, type LucideIcon } from 'lucide-react';
import { Badge, type BadgeTone } from './badge';

export type SignatureState = 'signed' | 'pending' | 'validating' | 'identityFailed' | 'rejected';

const STATES: Record<SignatureState, [string, BadgeTone, LucideIcon]> = {
  signed: ['Firmado', 'success', CircleCheck],
  pending: ['Pendiente', 'accent', Clock],
  validating: ['En validación', 'info', Hourglass],
  identityFailed: ['No se pudo validar la identidad', 'danger', CircleX],
  rejected: ['Rechazado', 'danger', CircleX],
};

/** The same words, color and icon wherever a signature is followed, with its date and time once made. */
export function SignatureBadge({ state, at }: { state: SignatureState; at?: string | undefined }) {
  const [label, tone, icon] = STATES[state];
  return (
    <span className="flex max-w-full flex-col items-end gap-1">
      <Badge tone={tone} icon={icon}>
        {label}
      </Badge>
      {at ? <span className="text-xs text-muted">{at}</span> : null}
    </span>
  );
}
