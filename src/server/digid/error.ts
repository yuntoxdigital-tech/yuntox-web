import 'server-only';

type DigidErrorCode = 'rejected' | 'unavailable' | 'timeout' | 'invalid-response';

/** Safe to log: it never includes DIGID's own text, which may carry names. */
interface DigidErrorContext {
  /** Path of the service that failed. */
  service?: string;
  /** HTTP status, when DIGID answered. */
  status?: number;
  /** Technical name of a connection failure. */
  reason?: string;
}

export class DigidError extends Error {
  constructor(
    readonly code: DigidErrorCode,
    detail: string,
    readonly context: DigidErrorContext = {},
  ) {
    super(`${code}: ${detail}`);
    this.name = 'DigidError';
  }
}
