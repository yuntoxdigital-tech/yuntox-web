import 'server-only';

/** A document that somebody already signed cannot be discarded. */
export class SigningStartedError extends Error {}
