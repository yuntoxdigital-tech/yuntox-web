import { currentDemoAccount } from '@/shared/http/demo-account';
import { canForgetEvidence, holdsEvidence, keepsEvidence, requiredEvidence } from '../domain/rules';
import type { AgreementRepository } from '../domain/repository';
import type { Agreement } from '../domain/types';
import { agreementRepository } from './agreement-repository';
import { indexedDbBlobStore, type BlobStore } from './blob-store';

type Agreements = Pick<AgreementRepository, 'list' | 'execute'>;

async function withdrawFrom(listed: Agreement, agreements: Agreements): Promise<void> {
  if (listed.role === 'guarantor') {
    if (listed.progress.guarantorProof && !keepsEvidence(listed))
      await agreements.execute(listed, { type: 'withdrawGuarantorProof' }, crypto.randomUUID());
    return;
  }
  if (!canForgetEvidence(listed)) return;
  let agreement = listed;
  for (const safeguard of requiredEvidence(listed).filter((id) => holdsEvidence(listed, id)))
    agreement = await agreements.execute(
      agreement,
      { type: 'withdrawEvidence', safeguard },
      crypto.randomUUID(),
    );
}

const filesOf = (agreements: Agreement[]): string[] =>
  agreements.flatMap(({ progress }) => [
    ...(progress.files ?? []).map(({ id }) => id),
    ...(progress.guarantorProof ? [progress.guarantorProof.id] : []),
  ]);

/** Deletes the copies that no agreement names, as the one left when two tabs replaced a document at once. */
export async function sweepFiles(
  account: string,
  agreements: Pick<AgreementRepository, 'list'>,
  files: BlobStore,
  savedBefore: number,
): Promise<void> {
  await files.deleteByAccount(account, new Set(filesOf(await agreements.list())), savedBefore);
}

/**
 * Deletes the files of an account and takes them and the references back from the agreements that allow it.
 * Calling it again finishes what an earlier call could not.
 */
export async function forgetFilesOf(
  account: string,
  agreements: Agreements,
  files: BlobStore,
): Promise<void> {
  const listed = await agreements.list();
  // The files go first: no agreement can hold them back.
  await files.deleteByAccount(account, new Set(filesOf(listed.filter(keepsEvidence))));
  let failure: unknown;
  for (const agreement of listed)
    await withdrawFrom(agreement, agreements).catch((error: unknown) => (failure = error));
  if (failure) throw failure;
}

/** How long a copy may take from arriving to being named by its agreement. */
const ON_ITS_WAY_MS = 60_000;

/** When the documents are opened. A failure only leaves the copy for the next time. */
export const sweepMyDocuments = (): void => {
  if (process.env.NEXT_PUBLIC_API_MODE === 'http') return;
  const before = Date.now() - ON_ITS_WAY_MS;
  void sweepFiles(currentDemoAccount(), agreementRepository, indexedDbBlobStore, before).catch(
    () => undefined,
  );
};

/** When the consent is withdrawn. Outside the demo the API deletes them. */
export const forgetMyDocuments = async (): Promise<void> => {
  if (process.env.NEXT_PUBLIC_API_MODE !== 'http')
    await forgetFilesOf(currentDemoAccount(), agreementRepository, indexedDbBlobStore);
};
