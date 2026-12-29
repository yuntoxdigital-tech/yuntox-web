import type { ResponseCommand } from './lifecycle';
import type { LinkView, ShareChannel, ShareLink } from './share-link';
import type { Agreement, AgreementSnapshot } from './types';

export interface ShareLinkRepository {
  /** One link per agreement. The other person reads the name of who shares. */
  create(agreement: Agreement, sharerName?: string): Promise<Pick<ShareLink, 'token' | 'expiresOn'>>;
  /** How the link was sent, when it can be told. It does not change the agreement. */
  recordChannel(agreement: Agreement, channel: ShareChannel): Promise<void>;
  resolve(token: string, signal?: AbortSignal): Promise<LinkView>;
  /**
   * Answers from another account, which becomes the other party. Fails with a conflict when what was seen
   * changed, and returns the agreement as the person who answered reads it.
   */
  respond(
    token: string,
    seen: AgreementSnapshot,
    command: ResponseCommand,
    idempotencyKey: string,
  ): Promise<Agreement>;
}
