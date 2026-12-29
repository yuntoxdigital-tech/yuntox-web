import { beforeEach, expect, it, vi } from 'vitest';
import {
  forgetOutdatedLoanDraft,
  hasOutdatedLoanDraft,
  readLoanDraft,
  readSimulatorForm,
  saveSimulatorForm,
} from './loan-draft';
import { defaultFormValues } from '../domain/loan-form-values';

const values = new Map<string, string>();

beforeEach(() => {
  values.clear();
  vi.stubGlobal('sessionStorage', {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    removeItem: (key: string) => void values.delete(key),
  });
});

it('keeps a half-filled simulator form', () => {
  const form = { ...defaultFormValues('financial', '2026-12-28'), principal: '12', rate: '1.' };
  saveSimulatorForm(form);
  expect(readSimulatorForm()).toEqual(form);
});

it('ignores anything that is not a form', () => {
  values.set('yuntox.simulator-form.v2', '{"principal":5}');
  expect(readSimulatorForm()).toBeNull();
});

it('does not read a draft of the previous version, and can say that there is one', () => {
  values.set('yuntox.loan-draft', '{"name":""}');
  expect(readLoanDraft()).toBeNull();
  expect(hasOutdatedLoanDraft()).toBe(true);
});

it('mentions the draft of the previous version only once', () => {
  values.set('yuntox.loan-draft', '{"name":""}');
  forgetOutdatedLoanDraft();
  expect(hasOutdatedLoanDraft()).toBe(false);
});
