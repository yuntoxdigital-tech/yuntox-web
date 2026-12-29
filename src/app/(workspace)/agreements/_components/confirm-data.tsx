'use client';

import { useProfile } from '@/features/profile/data/profile-queries';
import { ROUTES } from '@/shared/config/routes';
import { formatPhone } from '@/shared/lib/phone';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { KeyValues } from '@/shared/ui/key-values';
import { PageHeader } from '@/shared/ui/page-header';
import { QueryState } from '@/shared/ui/query-state';
import { TextLink } from '@/shared/ui/text-link';

interface ConfirmDataProps {
  phone: string;
  /** The one given when answering, for who has no profile yet. */
  name: string | undefined;
  onConfirm: () => void;
  isPending: boolean;
}

const maskCurp = (curp: string) => (curp ? `${curp.slice(0, 4)}••••••••••••${curp.slice(-2)}` : '');

export function ConfirmData({ phone, name, onConfirm, isPending }: ConfirmDataProps) {
  const profile = useProfile();
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Confirma tus datos" />
      <QueryState query={profile}>
        {(data) => {
          const fullName = [data?.firstNames, data?.paternalSurname, data?.maternalSurname]
            .filter(Boolean)
            .join(' ');
          return (
            <Card>
              <div className="space-y-4">
                <KeyValues
                  items={[
                    ['Nombre', fullName || name || 'Sin capturar'],
                    ['CURP', maskCurp(data?.curp ?? '') || 'Sin capturar'],
                    ['Teléfono', formatPhone(phone)],
                  ]}
                />
                <p>
                  <TextLink href={ROUTES.profile}>Corregir en mi perfil</TextLink>
                </p>
                <Button fullWidth isLoading={isPending} onClick={onConfirm}>
                  Confirmar y continuar
                </Button>
              </div>
            </Card>
          );
        }}
      </QueryState>
    </div>
  );
}
