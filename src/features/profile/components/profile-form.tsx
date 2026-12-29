'use client';

import { notifyError } from '@/shared/ui/notify-error';
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { notify } from '@/shared/ui/notify';
import { IS_DEMO } from '@/shared/config/env';
import { formatPhone } from '@/shared/lib/phone';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { SelectField } from '@/shared/ui/select-field';
import { TextField } from '@/shared/ui/text-field';
import { useSaveProfile } from '../data/profile-queries';
import {
  completeProfileSchema,
  EMPTY_PROFILE,
  MEXICAN_STATES,
  profileDraftSchema,
  withoutIdentityData,
  type Profile,
  type ProfileDraft,
} from '../domain/profile';
import { IdentityConsentField } from './identity-consent-field';

/** Express consent for identity data, apart from the general one and never checked beforehand. */
export interface IdentityConsent {
  /** When it was given for the current version, as text. */
  grantedOn: string | null;
  grant: () => Promise<unknown>;
  revoke: () => Promise<unknown>;
}

const CONSENT_NAME = 'identityConsent';

interface ProfileFormProps {
  phone: string;
  profile: Profile | null;
  identity: IdentityConsent;
  /** What is already known of a person who has no profile yet. */
  suggestion?: Partial<ProfileDraft>;
  /** The words of another story, where they differ. */
  wording?: { submit: string; draft: string; phoneHint: string };
  schema?: typeof completeProfileSchema;
}

const WORDING = {
  submit: 'Guardar perfil',
  draft: 'Guardar borrador',
  phoneHint: 'Es el número de tu cuenta.',
};

export function ProfileForm(props: ProfileFormProps) {
  const { phone, profile, identity, suggestion, wording = WORDING, schema = completeProfileSchema } = props;
  const saveProfile = useSaveProfile();
  const { register, handleSubmit, getValues, clearErrors, reset, formState } = useForm<ProfileDraft>({
    resolver: zodResolver(schema),
    defaultValues: profile ?? { ...EMPTY_PROFILE, ...suggestion },
  });
  const { errors } = formState;
  const field = (name: keyof ProfileDraft) => ({ ...register(name), error: errors[name]?.message });

  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isMissing, setIsMissing] = useState(false);
  const lacksConsent = !identity.grantedOn && !isAuthorized;

  const askForConsent = () => {
    setIsMissing(true);
    document.getElementsByName(CONSENT_NAME)[0]?.focus();
  };
  const withdraw = async () => {
    try {
      // The API deletes its own data; the demo has to do it here, before the permission ends.
      if (IS_DEMO && profile)
        await saveProfile.mutateAsync({ ...withoutIdentityData(profile), isComplete: false });
      await identity.revoke();
    } catch (error) {
      notifyError(error);
      return false;
    }
    reset(withoutIdentityData(getValues()));
    setIsAuthorized(false);
    setIsMissing(false);
    return true;
  };

  const save = async (draft: ProfileDraft, isComplete: boolean) => {
    // Nothing of this form is kept without the consent.
    if (lacksConsent) return askForConsent();
    try {
      if (!identity.grantedOn) await identity.grant();
    } catch (error) {
      return notifyError(error);
    }
    saveProfile.mutate(
      { ...draft, isComplete },
      {
        onSuccess: () => notify('success', isComplete ? 'Perfil completo.' : 'Borrador guardado.'),
        onError: (error) => notifyError(error),
      },
    );
  };
  const saveDraft = () => {
    clearErrors();
    void save(profileDraftSchema.parse(getValues()), false);
  };
  const isSaving = saveProfile.isPending;

  return (
    <form
      noValidate
      onSubmit={handleSubmit(
        (values) => save(values, true),
        // With another field wrong, that one comes first and already has the focus.
        () => setIsMissing(true),
      )}
      className="space-y-6"
    >
      <Card title="Datos personales" description="Como aparecen en tu identificación oficial.">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <TextField
            label="Nombre(s)"
            placeholder="Ej. Ana Lucía"
            autoComplete="given-name"
            {...field('firstNames')}
          />
          <TextField
            label="Apellido paterno"
            placeholder="Ej. López"
            autoComplete="family-name"
            {...field('paternalSurname')}
          />
          <TextField
            label="Apellido materno (opcional)"
            placeholder="Ej. García"
            {...field('maternalSurname')}
          />
          <TextField label="Fecha de nacimiento" type="date" autoComplete="bday" {...field('birthDate')} />
          <TextField
            label="Correo electrónico"
            placeholder="nombre@correo.com"
            type="email"
            autoComplete="email"
            {...field('email')}
          />
          <TextField label="Celular" value={formatPhone(phone)} readOnly hint={wording.phoneHint} />
          <TextField
            label="RFC"
            placeholder="Ej. LOGA900101AB1"
            maxLength={13}
            autoCapitalize="characters"
            {...field('rfc')}
            hint="13 caracteres."
          />
          <TextField
            label="CURP"
            placeholder="Ej. LOGA900101MDFPRN09"
            maxLength={18}
            autoCapitalize="characters"
            {...field('curp')}
            hint="18 caracteres."
          />
        </div>
      </Card>
      <Card title="Domicilio">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <TextField
            label="Calle y número"
            placeholder="Ej. Av. Juárez 120, int. 4"
            autoComplete="street-address"
            {...field('street')}
          />
          <TextField label="Colonia" placeholder="Ej. Centro" {...field('neighborhood')} />
          <TextField
            label="Código postal"
            placeholder="Ej. 06600"
            inputMode="numeric"
            maxLength={5}
            autoComplete="postal-code"
            {...field('postalCode')}
          />
          <TextField
            label="Ciudad o municipio"
            placeholder="Ej. Morelia"
            autoComplete="address-level2"
            {...field('city')}
          />
          <SelectField
            label="Estado"
            placeholder="Elige un estado"
            options={MEXICAN_STATES}
            {...field('state')}
          />
        </div>
      </Card>
      <IdentityConsentField
        grantedOn={identity.grantedOn}
        isChecked={isAuthorized}
        onCheck={setIsAuthorized}
        error={isMissing && lacksConsent ? 'Sin esta autorización no podemos guardar tus datos.' : undefined}
        inputName={CONSENT_NAME}
        onWithdraw={withdraw}
      />
      {/* The main action first, on screen and for the keyboard. */}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-end">
        <Button type="submit" isLoading={isSaving}>
          {wording.submit}
        </Button>
        {/* A draft would undo a complete profile and block formalizing. */}
        {profile?.isComplete ? null : (
          <Button variant="secondary" disabled={isSaving} onClick={saveDraft}>
            {wording.draft}
          </Button>
        )}
      </div>
    </form>
  );
}
