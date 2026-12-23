import type { AgreementCommand } from './lifecycle';
import type { Agreement, AgreementSnapshot, NewAgreement } from './types';

export interface AgreementRepository {
  list(signal?: AbortSignal): Promise<Agreement[]>;
  get(folio: string, signal?: AbortSignal): Promise<Agreement>;
  create(input: NewAgreement, idempotencyKey: string): Promise<Agreement>;
  /** Fails with a conflict when the agreement changed after the person saw it. */
  execute(seen: AgreementSnapshot, command: AgreementCommand, idempotencyKey: string): Promise<Agreement>;
}
