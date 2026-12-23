import 'server-only';
import { createHash } from 'node:crypto';

/**
 * DIGID identifies people by name alone: for a repeated name it returns the first person and ignores the new
 * email. The suffix makes each name and email pair unique, and always the same for the same person. DIGID removes parentheses.
 */
export function toSignatoryName(name: string, email: string): string {
  const digest = createHash('sha256').update(email.trim().toLowerCase()).digest('hex');
  return `${name.trim()} ${digest.slice(0, 8)}`;
}

/** The name without the suffix, nor the note DIGID adds after it (" - Sin RFC"). */
export const toPersonName = (signatoryName: string): string =>
  signatoryName.replace(/ [0-9a-f]{8}(?: - .*)?$/, '');
