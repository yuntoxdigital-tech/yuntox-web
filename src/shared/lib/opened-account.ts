/**
 * The account this tab was opened with. The cookie is shared by all tabs, so it may name somebody else by the
 * time a screen saves.
 */
let opened: string | null = null;

export const rememberOpenedAccount = (account: string | null): void => {
  opened = account;
};
export const openedAccount = (): string | null => opened;

export const ACCOUNT_HEADER = 'X-Yuntox-Account';
