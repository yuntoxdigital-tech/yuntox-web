import { beforeEach, expect, it, vi } from 'vitest';
import type { SigningRequest, SigningSession } from '@/shared/domain/signing';
import { AppError } from '@/shared/http/app-error';
import { prepareOnce } from './prepare-document';
import { referenceStore } from './reference-store';
import { signingClient } from './signing-client';

vi.mock('./reference-store', () => ({ referenceStore: { read: vi.fn(), save: vi.fn(), remove: vi.fn() } }));
vi.mock('./signing-client', () => ({ signingClient: { read: vi.fn(), prepare: vi.fn(), cancel: vi.fn() } }));

const FOLIO = 'YTX-1';
const request = { folio: FOLIO } as SigningRequest;
const session = (reference: string): SigningSession => ({ reference, status: 'pending', documents: [] });

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(signingClient.prepare).mockResolvedValue(session('new'));
  vi.mocked(signingClient.cancel).mockResolvedValue();
});

it('prepares a document and remembers its reference', async () => {
  vi.mocked(referenceStore.read).mockReturnValue(null);
  await expect(prepareOnce(FOLIO, request)).resolves.toEqual(session('new'));
  expect(referenceStore.save).toHaveBeenCalledWith(FOLIO, 'new');
  expect(signingClient.cancel).not.toHaveBeenCalled();
});

it('continues with the document that another tab prepared', async () => {
  vi.mocked(referenceStore.read).mockReturnValue('other-tab');
  vi.mocked(signingClient.read).mockResolvedValue(session('other-tab'));
  await expect(prepareOnce(FOLIO, request)).resolves.toEqual(session('other-tab'));
  expect(signingClient.prepare).not.toHaveBeenCalled();
});

it('cancels the new document when its reference cannot be saved', async () => {
  const full = new AppError('storage');
  vi.mocked(referenceStore.save).mockImplementation(() => {
    throw full;
  });
  // The reason that matters is the first one, even if cancelling fails too.
  vi.mocked(signingClient.cancel).mockRejectedValue(new AppError('network'));
  await expect(prepareOnce(FOLIO, request)).rejects.toBe(full);
  expect(signingClient.cancel).toHaveBeenCalledWith('new');
});
