import { Card } from '@/shared/ui/card';
import { PersonRow } from '@/shared/ui/person-row';
import { participants } from '../domain/party-names';
import type { Agreement } from '../domain/types';

const ABOUT = {
  lender: 'Acreedor · Presta el dinero',
  borrower: 'Deudor · Recibe el dinero',
  guarantor: 'Aval y obligado solidario',
} as const;

/** The two parties and, set apart, the person reading. */
export function GuarantorParticipants({ agreement }: { agreement: Agreement }) {
  return (
    <Card title="Quiénes participan">
      <ul className="space-y-1">
        {participants(agreement).map(({ side, name, isOwn }) => (
          <PersonRow key={side} name={name} role={ABOUT[side]} isOwn={isOwn} isHighlighted={isOwn} />
        ))}
      </ul>
    </Card>
  );
}
