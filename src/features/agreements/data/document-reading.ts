import { openedAccount } from '@/shared/lib/opened-account';

/** Which version of which document each person of this browser read to the end. */
const keyOf = () => `yuntox.read.${openedAccount() ?? ''}`;

export function readMarks(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(keyOf()) ?? '[]');
    return Array.isArray(value) ? value.filter((item) => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

export function saveMark(mark: string): void {
  try {
    localStorage.setItem(keyOf(), JSON.stringify([...new Set([...readMarks(), mark])]));
  } catch {
    // Without storage the reading only counts while the page is open.
  }
}
