import type { SigningParty, SigningRequest, SigningSession } from '@/shared/domain/signing';
import { AppError } from '@/shared/http/app-error';
import { referenceStore } from './reference-store';
import { signingClient } from './signing-client';

/** Null when no document has been prepared. One that ended is an error, so the person learns what happened. */
export async function readSession(
  folio: string,
  party: SigningParty,
  signal?: AbortSignal,
): Promise<SigningSession | null> {
  const reference = referenceStore.read(folio);
  if (!reference) return null;
  const session = await signingClient.read(reference, party, signal);
  if (session.status === 'cancelled') throw new AppError('conflict', 'signing-cancelled');
  return session;
}

/** Continues with the document of another tab, if there is one, instead of creating a second one. */
export async function prepareOnce(folio: string, request: SigningRequest): Promise<SigningSession> {
  const existing = await readSession(folio, 'creator');
  if (existing) return existing;
  const session = await signingClient.prepare(request);
  try {
    referenceStore.save(folio, session.reference);
  } catch (error) {
    // Without the reference nobody could follow or cancel it later. Our server logs its number if this fails.
    await signingClient.cancel(session.reference).catch(() => undefined);
    throw error;
  }
  return session;
}
