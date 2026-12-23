import 'server-only';
import { DigidError } from '../digid/error';
import { problem } from '../problem';
import { InvalidReferenceError } from './reference';

const isCredentialFailure = ({ status }: DigidError): boolean => status === 401 || status === 403;

/** Turns a failure into a problem the browser can explain. DIGID's own text stays out: it may carry names. */
export function toProblem(error: unknown): Response {
  if (error instanceof InvalidReferenceError) return problem(404, 'signing-not-found');
  if (!(error instanceof DigidError)) throw error;

  const { code, status } = error;
  console.error(JSON.stringify({ event: 'digid-failure', code, status }));
  if (isCredentialFailure(error)) return problem(503, 'signing-credentials');
  return code === 'rejected' ? problem(422, 'signing-rejected') : problem(502, 'signing-unavailable');
}
