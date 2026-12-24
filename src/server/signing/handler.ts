import 'server-only';
import { problem } from '../problem';
import { isSameOrigin } from '../same-origin';
import { readSigningConfig } from './availability';
import { toProblem } from './failure';
import { isOverLimit } from './rate-limit';
import { createSigningService, type SigningService } from './service';

/** What every signing route checks before doing its own work. */
export async function handleSigning(
  request: Request,
  operation: (service: SigningService) => Promise<Response>,
): Promise<Response> {
  const config = readSigningConfig(request.headers.get('host'));
  if (!config) return problem(404, 'signing-off');
  if (request.method !== 'GET') {
    if (!isSameOrigin(request)) return problem(403, 'cross-origin-request');
    // Cancelling creates nothing, so it stays possible after the limit.
    if (request.method === 'POST' && isOverLimit()) return problem(429, 'too-many-requests');
  }
  try {
    return await operation(createSigningService(config));
  } catch (error) {
    return toProblem(error);
  }
}
