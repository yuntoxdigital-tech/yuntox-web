/**
 * In the demo nothing is sent by itself, so a saved version waits for the person to send it again.
 */
type Sent = { folio: string; createdAt: string; version: number };

const keyOf = ({ folio, createdAt }: Sent) => `yuntox.resend.${folio}.${createdAt}`;

export const resendMemory = {
  mark: (agreement: Sent): void => localStorage.setItem(keyOf(agreement), String(agreement.version)),
  forget: (agreement: Sent): void => localStorage.removeItem(keyOf(agreement)),
  /** Read while rendering, so blocked storage answers no instead of failing. */
  isPending: (agreement: Sent): boolean => {
    try {
      return localStorage.getItem(keyOf(agreement)) === String(agreement.version);
    } catch {
      return false;
    }
  },
};

export const resendNotice = (version: number): string => `Guardamos la versión ${version}. Falta reenviarla.`;
