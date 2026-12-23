import { expect, it } from 'vitest';
import { isStrongPassword } from './password';

it.each([
  ['Demo2026!', true],
  ['demo2026!', false],
  ['DEMO2026!', false],
  ['DemoDemo!', false],
  ['Demo20266', false],
  ['De2026!', false],
  ['Demo 2026', false],
])('%s → %s', (password, expected) => expect(isStrongPassword(password)).toBe(expected));
