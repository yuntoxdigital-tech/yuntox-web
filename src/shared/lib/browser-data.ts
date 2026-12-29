const PREFIX = 'yuntox.';
/** Where the demo keeps the delivered files. */
export const DOCUMENTS_DATABASE = 'yuntox.documents';

/** With storage blocked there is nothing kept to protect, and failing would take the screen down. */
function ignoringBlockedStorage(action: () => void): void {
  try {
    action();
  } catch {
    // Nothing to do.
  }
}

/** Whoever uses this browser next must not find loans, profiles or signing references of the last person. */
export const clearBrowserData = (): void =>
  ignoringBlockedStorage(() => {
    for (const key of Object.keys(localStorage)) if (key.startsWith(PREFIX)) localStorage.removeItem(key);
    sessionStorage.clear();
    globalThis.indexedDB?.deleteDatabase(DOCUMENTS_DATABASE);
  });

/** Set for an instant so that the other tabs hear about it. */
export const SIGNED_OUT_KEY = `${PREFIX}signed-out`;

export const announceSignOut = (): void =>
  ignoringBlockedStorage(() => {
    localStorage.setItem(SIGNED_OUT_KEY, String(Date.now()));
    localStorage.removeItem(SIGNED_OUT_KEY);
  });

const OWNER_KEY = `${PREFIX}owner`;
/** What is written and not saved yet. Profiles are already kept by account. */
const DRAFT = /^yuntox\.(new-agreement|loan-draft|simulator-form|edit|protection)\b/;

/**
 * Drafts written while signed in belong to that account, also after its session expires. Those of a guest are
 * adopted by the first account that signs in, so a calculation survives creating it.
 */
export const claimDrafts = (account: string | null): void =>
  ignoringBlockedStorage(() => {
    const owner = sessionStorage.getItem(OWNER_KEY);
    if (owner && owner !== account) {
      for (const key of Object.keys(sessionStorage)) if (DRAFT.test(key)) sessionStorage.removeItem(key);
      sessionStorage.removeItem(OWNER_KEY);
    }
    if (account) sessionStorage.setItem(OWNER_KEY, account);
  });
