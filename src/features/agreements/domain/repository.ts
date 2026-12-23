import type { AgreementCommand } from './lifecycle';
import type { Agreement, NewAgreement } from './types';

export interface AgreementRepository {
  list(signal?: AbortSignal): Promise<Agreement[]>;
  get(folio: string, signal?: AbortSignal): Promise<Agreement>;
  create(input: NewAgreement, idempotencyKey: string): Promise<Agreement>;
  /** Fails with a conflict when the agreement is no longer at the version the user was looking at. */
  execute(
    agreement: Pick<Agreement, 'folio' | 'version'>,
    command: AgreementCommand,
    idempotencyKey: string,
  ): Promise<Agreement>;
}
