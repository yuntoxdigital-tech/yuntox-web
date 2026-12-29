import { describe, expect, it } from 'vitest';
import { checkProtection } from './protection-draft';
import {
  guarantorContactSchema,
  pledgeSchema,
  protectionOf,
  requiredNote,
  SAFEGUARD_IDS,
  withRequired,
  type SafeguardId,
} from './safeguards';

describe('required safeguards', () => {
  it.each<[SafeguardId[], SafeguardId[]]>([
    [[], []],
    [['personalReferences'], ['personalReferences']],
    [['loanContract'], ['officialId', 'proofOfAddress', 'loanContract']],
    [['promissoryNote'], ['officialId', 'proofOfAddress', 'promissoryNote']],
    [['guarantor'], ['officialId', 'proofOfAddress', 'loanContract', 'guarantor']],
    [['pledge'], ['officialId', 'proofOfAddress', 'loanContract', 'pledge']],
  ])('%j becomes %j', (chosen, expected) => expect(withRequired(chosen)).toEqual(expected));

  it('says why a safeguard cannot be removed', () => {
    expect(requiredNote('officialId', ['promissoryNote'])).toBe('Requerido para el contrato y el pagaré');
    expect(requiredNote('proofOfAddress', ['guarantor'])).toBe('Requerido para el contrato y el pagaré');
    expect(requiredNote('loanContract', ['pledge'])).toBe('Requerido para el aval y la garantía');
    expect(requiredNote('loanContract', ['promissoryNote'])).toBeNull();
    expect(requiredNote('officialId', ['personalReferences'])).toBeNull();
  });
});

describe('protection meter', () => {
  it.each<[SafeguardId[], number, string, string]>([
    [[], 0, 'Acuerdo de confianza', 'low'],
    [['officialId'], 1, 'Protección Básica', 'low'],
    [['officialId', 'proofOfAddress'], 2, 'Protección Básica', 'low'],
    [['officialId', 'proofOfAddress', 'personalReferences'], 3, 'Protección Básica', 'medium'],
    [['officialId', 'proofOfAddress', 'promissoryNote'], 4, 'Protección Alta', 'medium'],
    [
      ['officialId', 'proofOfAddress', 'personalReferences', 'promissoryNote'],
      5,
      'Protección Alta',
      'medium',
    ],
    [
      ['officialId', 'proofOfAddress', 'personalReferences', 'loanContract', 'promissoryNote'],
      6,
      'Protección Alta',
      'high',
    ],
    [
      ['officialId', 'proofOfAddress', 'loanContract', 'promissoryNote', 'guarantor', 'pledge'],
      7,
      'Protección Máxima',
      'high',
    ],
    [[...SAFEGUARD_IDS], 8, 'Protección Máxima', 'high'],
  ])('%j gives %i points', (chosen, points, label, level) =>
    expect(protectionOf(chosen)).toEqual({ points, label, level }),
  );
});

describe('support data', () => {
  const contact = { name: 'Persona Aval', whatsapp: '5500000001', email: 'aval@example.com' };
  it('accepts complete data', () => {
    expect(guarantorContactSchema.safeParse(contact).success).toBe(true);
    expect(pledgeSchema.safeParse({ description: 'Motocicleta 2020', valueCents: 1 }).success).toBe(true);
  });
  it.each([{ name: ' ' }, { whatsapp: '550000000' }, { whatsapp: '55000000012' }, { email: 'aval@' }])(
    'rejects a guarantor with %j',
    (change) => expect(guarantorContactSchema.safeParse({ ...contact, ...change }).success).toBe(false),
  );
  it.each([{ description: '  ' }, { valueCents: 0 }])('rejects a pledge with %j', (change) =>
    expect(pledgeSchema.safeParse({ description: 'Motocicleta', valueCents: 1, ...change }).success).toBe(
      false,
    ),
  );
});

describe('data of the guarantor and the pledge', () => {
  const contact = { name: 'Persona Aval', whatsapp: '5500000001', email: 'aval@example.com' };

  it.each(['55 0000 0001', '55-0000-0001', '+52 55 0000 0001', '+525500000001', '(55) 0000 0001'])(
    'saves %s as ten digits',
    (whatsapp) => expect(guarantorContactSchema.parse({ ...contact, whatsapp }).whatsapp).toBe('5500000001'),
  );

  it('rejects a name without letters and an email that is too long', () => {
    expect(guarantorContactSchema.safeParse({ ...contact, name: '12345' }).success).toBe(false);
    const email = `${'a'.repeat(64)}@${'b'.repeat(63)}.${'c'.repeat(63)}.${'d'.repeat(63)}.com`;
    expect(guarantorContactSchema.safeParse({ ...contact, email }).success).toBe(false);
  });

  it('says that a value is too high instead of asking for it', () => {
    const { errors } = checkProtection('borrower', {
      chosen: ['pledge'],
      contact,
      pledge: { description: 'Casa', value: '1000000000' },
    });
    expect(errors.pledge.valueCents).toEqual(['El valor máximo es $999,999,999.99.']);
  });
});
