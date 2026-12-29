import { expect, it } from 'vitest';
import { changedFields } from './changed-fields';
import { defaultFormValues } from './loan-form-values';

const original = {
  ...defaultFormValues('popular', '2026-12-28'),
  principal: '10000',
  fixedInterest: '1500',
  installmentCount: '12',
};

it('marks what differs and unmarks it when the value returns', () => {
  expect([...changedFields(original, { ...original, principal: '12000' })]).toEqual(['principal']);
  expect([...changedFields(original, { ...original, principal: '10000' })]).toEqual([]);
});

it('compares amounts and not how they are written', () => {
  expect(changedFields(original, { ...original, principal: '10,000.00', name: ' ' }).size).toBe(0);
});
