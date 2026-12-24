import { expect, it, vi } from 'vitest';
import { SIGNING_MESSAGES } from '@/features/signing/components/signing-messages';
import { DigidError } from '../digid/error';
import { toProblem } from './failure';

it.each([
  [new DigidError('rejected', 'x', { status: 401 }), 503, 'signing-credentials'],
  [new DigidError('rejected', 'x', { status: 400 }), 422, 'signing-rejected'],
  [new DigidError('timeout', 'x'), 504, 'signing-timeout'],
  [new DigidError('unavailable', 'x', { status: 500 }), 502, 'signing-unavailable'],
  [new DigidError('invalid-response', 'x'), 502, 'signing-invalid-response'],
])('gives every failure of DIGID its own explanation: %s', async (error, status, type) => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const response = toProblem(error);
  expect(response.status).toBe(status);
  expect(await response.json()).toMatchObject({ type });
  expect(SIGNING_MESSAGES).toHaveProperty([type]);
  log.mockRestore();
});
