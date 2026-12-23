import type { ProfileDraft } from '../domain/profile';

/** Fictional person used by the demo account and the "fill with sample data" action. */
export const SAMPLE_PROFILE: ProfileDraft = {
  firstNames: 'Ana',
  paternalSurname: 'Ejemplo',
  maternalSurname: 'Prueba',
  birthDate: '1990-01-01',
  email: 'demo@example.com',
  rfc: 'XXXX900101H00',
  curp: 'XXXX900101MDFXXX01',
  street: 'Calle de ejemplo 123',
  neighborhood: 'Colonia de prueba',
  postalCode: '00000',
  city: 'Morelia',
  state: 'Michoacán',
  accepted: false,
};
