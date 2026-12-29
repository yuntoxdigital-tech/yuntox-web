import { formatMoney } from '@/shared/lib/money';
import { formatPhone } from '@/shared/lib/phone';
import { Card } from '@/shared/ui/card';
import { KeyValues } from '@/shared/ui/key-values';
import type { AgreementProtection } from '../domain/types';

/** The guarantor and the pledge described by who asks for the loan. */
export function SupportDetails({ guarantorContact, pledge }: Omit<AgreementProtection, 'safeguards'>) {
  return (
    <>
      {guarantorContact ? (
        <Card title="Datos del aval">
          <KeyValues
            items={[
              ['Nombre', guarantorContact.name],
              ['WhatsApp', guarantorContact.whatsapp && formatPhone(guarantorContact.whatsapp)],
              ['Correo', guarantorContact.email],
            ].flatMap(([label = '', value]) => (value ? [[label, value] as const] : []))}
          />
        </Card>
      ) : null}
      {pledge ? (
        <Card title="Garantía">
          <KeyValues
            items={[
              ['Bien', pledge.description],
              ['Valor aproximado', formatMoney(pledge.valueCents)],
            ]}
          />
        </Card>
      ) : null}
    </>
  );
}
