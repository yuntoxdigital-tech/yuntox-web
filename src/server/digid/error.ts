type DigidErrorCode = 'rejected' | 'unavailable' | 'invalid-response';

export class DigidError extends Error {
  constructor(
    readonly code: DigidErrorCode,
    detail: string,
    /** HTTP status, when DIGID answered. */
    readonly status?: number,
  ) {
    super(`${code}: ${detail}`);
    this.name = 'DigidError';
  }
}
