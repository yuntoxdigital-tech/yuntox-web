'use client';

import { useState } from 'react';
import { GuarantorProof } from '@/features/agreements/components/guarantor-proof';
import { UnavailableStep } from '@/features/agreements/components/unavailable-step';
import { canSubmitGuarantorProof } from '@/features/agreements/domain/rules';
import type { Agreement } from '@/features/agreements/domain/types';
import { ProfileForm } from '@/features/profile/components/profile-form';
import { useProfile } from '@/features/profile/data/profile-queries';
import { guarantorProfileSchema } from '@/features/profile/domain/profile';
import { PageHeader } from '@/shared/ui/page-header';
import { QueryState } from '@/shared/ui/query-state';
import { useIdentityConsent } from '../../_components/use-identity-consent';

const AVAL_WORDING = {
  submit: 'Guardar y continuar',
  draft: 'Guardar borrador y completar más tarde',
  phoneHint: 'Número autenticado con código de WhatsApp',
};

/** The data of the guarantor, its own consent and its proof of address. */
export function GuarantorDataStep({ agreement, phone }: { agreement: Agreement; phone: string }) {
  const identity = useIdentityConsent();
  const query = useProfile();
  const [wasAsked, setWasAsked] = useState(false);
  // Who had signed and delivered again stays here, to read what it delivered.
  const hasDelivered = agreement.status === 'accepted' && agreement.progress.guarantorProof !== undefined;
  if (!canSubmitGuarantorProof(agreement) && !hasDelivered)
    return <UnavailableStep folio={agreement.folio} />;
  const [firstNames = '', ...surnames] = (agreement.guarantorContact?.name ?? '').split(/\s+/);
  const suggestion = {
    firstNames,
    paternalSurname: surnames.join(' '),
    email: agreement.guarantorContact?.email ?? '',
  };

  return (
    <div className="mx-auto max-w-2xl">
      <QueryState query={query}>
        {(profile) =>
          profile?.isComplete && identity.grantedOn ? (
            <>
              <PageHeader
                eyebrow={`Folio ${agreement.folio}`}
                title="Valida tu identidad y respaldo"
                description={
                  agreement.progress.guarantorProof
                    ? 'Tu comprobante de domicilio está cargado.'
                    : 'Falta tu comprobante de domicilio para poder firmar.'
                }
              />
              <GuarantorProof
                agreement={agreement}
                signer={{ name: `${profile.firstNames} ${profile.paternalSurname}`, email: profile.email }}
                isArriving={wasAsked}
              />
            </>
          ) : (
            <div onSubmitCapture={() => setWasAsked(true)}>
              <PageHeader
                eyebrow="Paso 1 de 1 · Datos oficiales"
                title="Completa tu perfil"
                description="Estos datos aparecen en el contrato y el pagaré. Las otras personas no ven tu RFC ni tu CURP."
              />
              <ProfileForm
                phone={phone}
                profile={profile}
                identity={identity}
                suggestion={suggestion}
                wording={AVAL_WORDING}
                schema={guarantorProfileSchema}
              />
            </div>
          )
        }
      </QueryState>
    </div>
  );
}
