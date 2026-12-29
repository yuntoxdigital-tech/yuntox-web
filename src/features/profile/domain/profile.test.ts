import { describe, expect, it } from 'vitest';
import { SAMPLE_PROFILE } from '../data/sample-profile';
import { completeProfileSchema, EMPTY_PROFILE, guarantorProfileSchema, profileDraftSchema } from './profile';

const complete = SAMPLE_PROFILE;

it('accepts a complete profile and normalizes identifiers', () => {
  const result = completeProfileSchema.parse({ ...complete, rfc: ' xxxx900101h00 ' });
  expect(result.rfc).toBe('XXXX900101H00');
});

it('accepts an empty draft', () => expect(profileDraftSchema.safeParse(EMPTY_PROFILE).success).toBe(true));

it.each([
  ['firstNames', '  '],
  ['birthDate', '2999-01-01'],
  ['birthDate', '1899-12-31'],
  ['birthDate', '2020-01-01'],
  ['email', 'demo@'],
  ['rfc', 'XXX900101H00'],
  ['curp', 'XXXX900101ZDFXXX01'],
  ['postalCode', '1234'],
  ['state', 'Texas'],
])('requires a valid %s', (field, value) => {
  const result = completeProfileSchema.safeParse({ ...complete, [field]: value });
  expect(result.error?.issues.map(({ path }) => path[0])).toEqual([field]);
});

describe('profile of a guarantor', () => {
  it('asks a CURP that carries the birth date', () => {
    expect(guarantorProfileSchema.safeParse(SAMPLE_PROFILE).success).toBe(true);
    expect(guarantorProfileSchema.safeParse({ ...SAMPLE_PROFILE, birthDate: '1990-01-02' }).success).toBe(
      false,
    );
  });

  it('asks an RFC that carries the birth date too', () => {
    const result = guarantorProfileSchema.safeParse({ ...SAMPLE_PROFILE, rfc: 'XXXX900102H00' });
    expect(result.error?.issues.map(({ path }) => path[0])).toEqual(['rfc']);
  });
});
