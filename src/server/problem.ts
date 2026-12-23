import 'server-only';

/** Problem Details (RFC 9457). */
export const problem = (status: number, type: string): Response =>
  Response.json({ type, status }, { status, headers: { 'Content-Type': 'application/problem+json' } });
