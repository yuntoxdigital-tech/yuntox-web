import { z } from 'zod';
import { ageOn, businessDate, isIsoDate } from '@/shared/lib/dates';

export const MEXICAN_STATES = [
  'Aguascalientes',
  'Baja California',
  'Baja California Sur',
  'Campeche',
  'Chiapas',
  'Chihuahua',
  'Ciudad de México',
  'Coahuila',
  'Colima',
  'Durango',
  'Estado de México',
  'Guanajuato',
  'Guerrero',
  'Hidalgo',
  'Jalisco',
  'Michoacán',
  'Morelos',
  'Nayarit',
  'Nuevo León',
  'Oaxaca',
  'Puebla',
  'Querétaro',
  'Quintana Roo',
  'San Luis Potosí',
  'Sinaloa',
  'Sonora',
  'Tabasco',
  'Tamaulipas',
  'Tlaxcala',
  'Veracruz',
  'Yucatán',
  'Zacatecas',
] as const;

const EARLIEST_BIRTH_DATE = '1900-01-01';
const ADULT_AGE = 18;
const RFC_PATTERN = /^[A-ZÑ&]{4}\d{6}[A-Z\d]{3}$/;
const CURP_PATTERN = /^[A-Z]{4}\d{6}[HMX][A-Z]{5}[A-Z\d]\d$/;

const required = z.string().trim().min(1, 'Campo obligatorio.');
const upperCase = z.string().trim().toUpperCase();

/** A draft accepts any partial data; formats are only required to complete the profile. */
export const profileDraftSchema = z.object({
  firstNames: z.string().trim(),
  paternalSurname: z.string().trim(),
  maternalSurname: z.string().trim(),
  birthDate: z.string(),
  email: z.string().trim(),
  rfc: upperCase,
  curp: upperCase,
  street: z.string().trim(),
  neighborhood: z.string().trim(),
  postalCode: z.string().trim(),
  city: z.string().trim(),
  state: z.string(),
  accepted: z.boolean(),
});

export const completeProfileSchema = profileDraftSchema.extend({
  firstNames: required,
  paternalSurname: required,
  birthDate: z
    .string()
    .refine((date) => isIsoDate(date) && date >= EARLIEST_BIRTH_DATE && date <= businessDate(), {
      message: 'Elige una fecha válida.',
      abort: true,
    })
    .refine((date) => ageOn(date, businessDate()) >= ADULT_AGE, 'Debes ser mayor de edad.'),
  email: z.email('Revisa el correo.'),
  rfc: upperCase.regex(RFC_PATTERN, 'Revisa el formato del RFC.'),
  curp: upperCase.regex(CURP_PATTERN, 'Revisa el formato de la CURP.'),
  street: required,
  neighborhood: required,
  postalCode: z
    .string()
    .trim()
    .regex(/^\d{5}$/, 'Son 5 dígitos.'),
  city: required,
  state: z.string().refine((state) => MEXICAN_STATES.some((name) => name === state), 'Elige un estado.'),
  accepted: z.boolean().refine(Boolean, 'Acepta las condiciones para continuar.'),
});

export const profileSchema = profileDraftSchema.extend({ isComplete: z.boolean() });

export type ProfileDraft = z.infer<typeof profileDraftSchema>;
export type Profile = z.infer<typeof profileSchema>;

export const EMPTY_PROFILE: ProfileDraft = {
  firstNames: '',
  paternalSurname: '',
  maternalSurname: '',
  birthDate: '',
  email: '',
  rfc: '',
  curp: '',
  street: '',
  neighborhood: '',
  postalCode: '',
  city: '',
  state: '',
  accepted: false,
};

export interface ProfileRepository {
  /** Null when the account has not saved a profile yet. */
  load(signal?: AbortSignal): Promise<Profile | null>;
  save(profile: Profile): Promise<Profile>;
}

export const firstNameOf = (profile: Profile | null | undefined): string =>
  profile?.firstNames.split(/\s+/)[0] ?? '';
