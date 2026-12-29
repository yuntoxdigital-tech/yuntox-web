import { z } from 'zod';
import { protectionDraftSchema, toProtectionDraft, type ProtectionDraft } from '../domain/protection-draft';
import type { Agreement } from '../domain/types';

/** Keeps step 2 of an unshared agreement while the person goes back to step 1 or leaves, in this tab. */
type Identity = { folio: string; createdAt: string };

// The creation instant tells apart equal folios of different accounts.
const keyOf = ({ folio, createdAt }: Identity) => `yuntox.protection.${folio}.${createdAt}`;

/** `base` is what was saved when the person marked the draft. */
const keptSchema = z.object({ base: protectionDraftSchema, draft: protectionDraftSchema });

export const protectionMemory = {
  /** A conflict means the saved safeguards changed afterwards, so the draft would erase them. */
  read(agreement: Agreement): { draft: ProtectionDraft; isConflict: boolean } | null {
    try {
      const stored: unknown = JSON.parse(sessionStorage.getItem(keyOf(agreement)) ?? 'null');
      const kept = keptSchema.safeParse(stored).data;
      if (!kept) return null;
      const saved = protectionDraftSchema.parse(toProtectionDraft(agreement));
      return { draft: kept.draft, isConflict: JSON.stringify(kept.base) !== JSON.stringify(saved) };
    } catch {
      return null;
    }
  },
  save(agreement: Agreement, draft: ProtectionDraft): void {
    try {
      const kept = { base: toProtectionDraft(agreement), draft };
      sessionStorage.setItem(keyOf(agreement), JSON.stringify(kept));
    } catch {
      // Only a convenience: the step works without it.
    }
  },
  forget: (agreement: Identity): void => sessionStorage.removeItem(keyOf(agreement)),
};
