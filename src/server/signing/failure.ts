import 'server-only';
import { DigidError } from '../digid/error';
import { problem } from '../problem';
import { InvalidReferenceError } from './reference';
import { SigningStartedError } from './signing-started-error';

function toDigidProblem({ code, context: { status, service } }: DigidError): Response {
  // Asked for a document that DIGID does not have: it is gone, not refused.
  if (status === 404 && service?.endsWith('info_document')) return problem(404, 'signing-not-found');
  if (status === 401 || status === 403) return problem(503, 'signing-credentials');
  if (code === 'timeout') return problem(504, 'signing-timeout');
  if (code === 'invalid-response') return problem(502, 'signing-invalid-response');
  return code === 'rejected' ? problem(422, 'signing-rejected') : problem(502, 'signing-unavailable');
}

/** Turns a failure into a problem the browser can explain. DIGID's own text stays out: it may carry names. */
export function toProblem(error: unknown): Response {
  if (error instanceof InvalidReferenceError) return problem(404, 'signing-not-found');
  if (error instanceof SigningStartedError) return problem(409, 'signing-started');
  if (!(error instanceof DigidError)) throw error;

  console.error(JSON.stringify({ event: 'digid-failure', code: error.code, ...error.context }));
  return toDigidProblem(error);
}
