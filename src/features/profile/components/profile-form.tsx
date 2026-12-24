'use client';

import { notifyError } from '@/shared/ui/notify-error';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { notify } from '@/shared/ui/notify';
import { IS_DEMO } from '@/shared/config/env';
import { formatPhone } from '@/shared/lib/phone';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { SelectField } from '@/shared/ui/select-field';
import { TextField } from '@/shared/ui/text-field';
import { LegalConsent } from '@/shared/ui/legal-consent';
import { useSaveProfile } from '../data/profile-queries';
import { SAMPLE_PROFILE } from '../data/sample-profile';
import {
  completeProfileSchema,
  EMPTY_PROFILE,
  MEXICAN_STATES,
  profileDraftSchema,
  type Profile,
  type ProfileDraft,
} from '../domain/profile';

interface ProfileFormProps {
  phone: string;
  profile: Profile | null;
}

export function ProfileForm({ phone, profile }: ProfileFormProps) {
  const saveProfile = useSaveProfile();
  const { register, handleSubmit, getValues, reset, clearErrors, formState } = useForm<ProfileDraft>({
    resolver: zodResolver(completeProfileSchema),
    defaultValues: profile ?? EMPTY_PROFILE,
  });
  const { errors } = formState;
  const field = (name: keyof ProfileDraft) => ({ ...register(name), error: errors[name]?.message });

  const save = (draft: ProfileDraft, isComplete: boolean) =>
    saveProfile.mutate(
      { ...draft, isComplete },
      {
        onSuccess: () => notify('success', isComplete ? 'Perfil completo.' : 'Borrador guardado.'),
        onError: (error) => notifyError(error),
      },
    );
  const saveDraft = () => {
    clearErrors();
    save(profileDraftSchema.parse(getValues()), false);
  };
  const isSaving = saveProfile.isPending;

  return (
    <form noValidate onSubmit={handleSubmit((values) => save(values, true))} className="space-y-6">
      <Card
        title="Datos personales"
        description="Como aparecen en tu identificación oficial."
        action={
          IS_DEMO ? (
            <Button variant="secondary" onClick={() => reset({ ...SAMPLE_PROFILE, accepted: true })}>
              Usar datos de prueba
            </Button>
          ) : null
        }
      >
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <TextField label="Nombre(s)" autoComplete="given-name" {...field('firstNames')} />
          <TextField label="Apellido paterno" autoComplete="family-name" {...field('paternalSurname')} />
          <TextField label="Apellido materno (opcional)" {...field('maternalSurname')} />
          <TextField label="Fecha de nacimiento" type="date" autoComplete="bday" {...field('birthDate')} />
          <TextField label="Correo electrónico" type="email" autoComplete="email" {...field('email')} />
          <TextField label="Celular" value={formatPhone(phone)} readOnly hint="Es el número de tu cuenta." />
          <TextField
            label="RFC"
            maxLength={13}
            autoCapitalize="characters"
            {...field('rfc')}
            hint="13 caracteres."
          />
          <TextField
            label="CURP"
            maxLength={18}
            autoCapitalize="characters"
            {...field('curp')}
            hint="18 caracteres."
          />
        </div>
      </Card>
      <Card title="Domicilio">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <TextField label="Calle y número" autoComplete="street-address" {...field('street')} />
          <TextField label="Colonia" {...field('neighborhood')} />
          <TextField
            label="Código postal"
            inputMode="numeric"
            maxLength={5}
            autoComplete="postal-code"
            {...field('postalCode')}
          />
          <TextField label="Ciudad o municipio" autoComplete="address-level2" {...field('city')} />
          <SelectField
            label="Estado"
            placeholder="Elige un estado"
            options={MEXICAN_STATES}
            {...field('state')}
          />
        </div>
      </Card>
      <LegalConsent
        label="Acepto las condiciones de demostración para formalizar acuerdos."
        {...register('accepted')}
        error={errors.accepted?.message}
      />
      <div className="flex flex-wrap justify-end gap-3">
        {/* A draft would undo a complete profile and block formalizing. */}
        {profile?.isComplete ? null : (
          <Button variant="secondary" disabled={isSaving} onClick={saveDraft}>
            Guardar borrador
          </Button>
        )}
        <Button type="submit" isLoading={isSaving}>
          Guardar perfil
        </Button>
      </div>
    </form>
  );
}
