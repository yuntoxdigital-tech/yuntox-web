import type { Notice } from './notices';

export interface NoticeRepository {
  list(signal?: AbortSignal): Promise<Notice[]>;
  markRead(ids: readonly string[]): Promise<void>;
}
