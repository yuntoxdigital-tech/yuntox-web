import { z } from 'zod';
import { AppError } from '@/shared/http/app-error';
import { businessDate } from '@/shared/lib/dates';
import { fromCounterparty } from '../domain/participation';
import { nounOf } from '../domain/noun';
import { createShareLink, linkExpiresOn, linkState } from '../domain/share-link';
import type { ShareLinkRepository } from '../domain/share-link-repository';
import { withExpiry } from '../domain/rules';
import { changed, keepingHidden } from './demo-agreement-repository';
import {
  nextFolio,
  readAgreements,
  sharedWith,
  viewOfOwner,
  viewOfParticipant,
  writeAgreements,
  type DemoStorage,
} from './demo-agreement-store';

const KEY = 'yuntox.share-links';

const storedSchema = z.array(
  z.object({
    token: z.string(),
    account: z.string(),
    folio: z.string(),
    expiresOn: z.string(),
    channels: z.array(z.object({ channel: z.string(), at: z.string() })).optional(),
  }),
);
type StoredLink = z.infer<typeof storedSchema>[number];

/** Links of this browser only: there is no server that another device could ask. */
export function createDemoShareLinkRepository(
  storage: () => DemoStorage,
  account: () => string,
): ShareLinkRepository {
  const read = (): StoredLink[] => {
    try {
      return storedSchema.parse(JSON.parse(storage().getItem(KEY) ?? '[]'));
    } catch {
      throw new AppError('storage');
    }
  };
  const write = (links: StoredLink[]): void => {
    try {
      storage().setItem(KEY, JSON.stringify(links));
    } catch {
      throw new AppError('storage');
    }
  };

  /** The link and the agreement it points to, as saved by its owner. */
  const lookUp = (token: string) => {
    const link = read().find((candidate) => candidate.token === token);
    const records = link ? readAgreements(storage(), link.account) : [];
    const record = records.find(({ folio }) => folio === link?.folio);
    const state = linkState(link, record, businessDate());
    return link && record ? { state, link, records, record } : { state, link: undefined };
  };

  /** A tab opened by another account reads a link as anybody without a session does. */
  const reader = (): { me: string; isSessionRejected: boolean } => {
    try {
      return { me: account(), isSessionRejected: false };
    } catch {
      return { me: '', isSessionRejected: true };
    }
  };

  return {
    async create(agreement, sharerName) {
      const links = read();
      const owner = account();
      const today = businessDate();
      if (sharerName) {
        const records = readAgreements(storage(), owner);
        writeAgreements(
          storage(),
          owner,
          records.map((record) =>
            record.folio === agreement.folio ? { ...record, initiatorName: sharerName } : record,
          ),
        );
      }
      // Links saved earlier, one per version, keep opening; the latest one is handed out again.
      const kept = links.findLast((link) => link.account === owner && link.folio === agreement.folio);
      // A sent proposal counts from the day it was sent or sent again; a draft, from the day of its link.
      const isDraftRunning = agreement.status !== 'sent' && kept !== undefined && kept.expiresOn >= today;
      const expiresOn = isDraftRunning ? kept.expiresOn : linkExpiresOn(agreement, today);
      const link = kept ? { ...kept, expiresOn } : { ...createShareLink(agreement, today), account: owner };
      write(kept ? links.map((other) => (other === kept ? link : other)) : [...links, link]);
      return { token: link.token, expiresOn: link.expiresOn };
    },
    async recordChannel({ folio }, channel) {
      const owner = account();
      const links = read();
      const latest = links.findLast((link) => link.account === owner && link.folio === folio);
      if (!latest) return;
      const channels = [...(latest.channels ?? []), { channel, at: new Date().toISOString() }];
      write(links.map((link) => (link === latest ? { ...link, channels } : link)));
    },
    async resolve(token) {
      const found = lookUp(token);
      const { state } = found;
      const { me, isSessionRejected } = reader();
      const rejected = isSessionRejected ? { isSessionRejected } : {};
      if (!found.link) return { state, ...rejected };
      const { link, record } = found;
      const kind = nounOf(record) === 'solicitud' ? ('request' as const) : ('proposal' as const);
      if (me === link.account) return { state, kind, folio: record.folio };
      if (!me) return { state, kind, ...rejected };
      // The first account that answered is the other party: for any other the link says nothing.
      if (record.participant && record.participant !== me) return { state: 'invalid' };
      const joined = record.participant ? { joinedFolio: record.folio } : {};
      if (state !== 'valid') return { state, kind, ...joined };
      const proposal = viewOfParticipant(withExpiry(record, businessDate()));
      // Who already answered is asked again only when there is a new version to answer.
      if (record.participant && proposal.status !== 'sent') return { state, kind, ...joined };
      return { state, kind, ...joined, proposal };
    },
    async respond(token, seen, command) {
      const me = account();
      const found = lookUp(token);
      if (!me) throw new AppError('unauthorized');
      if (!found.link) throw new AppError('notFound');
      const { link, records, record, state } = found;
      if (me === link.account) throw new AppError('forbidden', 'own-proposal');
      if (record.participant && record.participant !== me) throw new AppError('notFound');
      if (state !== 'valid') throw new AppError('conflict', 'command-not-allowed');
      const next = changed(viewOfParticipant(record), seen, command, {
        partyPhones: [link.account, me],
        stored: record,
      });

      // Both have to find it under the same folio, so one saved before that clashes is given another.
      const taken = [
        ...readAgreements(storage(), me),
        ...sharedWith(storage(), me).map((item) => item.record),
      ];
      const isClash = !record.participant && taken.some(({ folio }) => folio === record.folio);
      const folio = isClash ? nextFolio(storage(), businessDate().slice(0, 4)) : record.folio;
      const merged = keepingHidden(record, fromCounterparty(viewOfOwner(record), next));
      const saved = { ...merged, folio, participant: me, responderPhoneEnding: me.slice(-4) };
      writeAgreements(
        storage(),
        link.account,
        records.map((current) => (current.folio === record.folio ? saved : current)),
      );
      if (isClash)
        write(
          read().map((current) =>
            current.account === link.account && current.folio === record.folio
              ? { ...current, folio }
              : current,
          ),
        );
      return viewOfParticipant(saved);
    },
  };
}
