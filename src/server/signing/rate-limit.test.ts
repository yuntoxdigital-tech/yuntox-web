import { expect, it } from 'vitest';
import { isOverLimit } from './rate-limit';

const WINDOW_MS = 10 * 60 * 1000;

it('stops after 60 writes and starts again when the window ends', () => {
  const start = 1_000_000_000;
  const attempts = Array.from({ length: 61 }, () => isOverLimit(start));
  expect(attempts.indexOf(true)).toBe(60);
  expect(isOverLimit(start + WINDOW_MS - 1)).toBe(true);
  expect(isOverLimit(start + WINDOW_MS)).toBe(false);
});
