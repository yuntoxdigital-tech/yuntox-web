const UNSUPPORTED = /[^\n\u0020-\u007e\u00a0-\u00ff]/gu;

/**
 * The standard PDF fonts only have Latin-1 characters and print others as unrelated symbols. Accents they lack are
 * removed, and anything else becomes a visible "?" instead of a wrong letter.
 */
export const toPrintableText = (text: string): string =>
  text
    .normalize('NFC')
    .replace(UNSUPPORTED, (character) => character.normalize('NFD').replace(/\p{M}/gu, ''))
    .replace(UNSUPPORTED, '?');
