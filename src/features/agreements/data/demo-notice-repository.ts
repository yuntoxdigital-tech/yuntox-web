import { z } from 'zod';
import { AppError } from '@/shared/http/app-error';
import { businessDate } from '@/shared/lib/dates';
import { noticesOf } from '../domain/notices';
import type { NoticeRepository } from '../domain/notice-repository';
import type { AgreementRepository } from '../domain/repository';

const readSchema = z.array(z.string());

/** Notices are derived from the agreements on each read; only which ones were read is saved. */
export function createDemoNoticeRepository(
  storage: () => Pick<Storage, 'getItem' | 'setItem'>,
  account: () => string,
  agreements: Pick<AgreementRepository, 'list'>,
): NoticeRepository {
  const key = () => `yuntox.notices.read.${account()}`;
  const readIds = (): string[] => {
    const mine = key();
    try {
      return readSchema.parse(JSON.parse(storage().getItem(mine) ?? '[]'));
    } catch {
      throw new AppError('storage');
    }
  };

  return {
    async list() {
      const read = new Set(readIds());
      return noticesOf(await agreements.list(), businessDate()).map((notice) => ({
        ...notice,
        isRead: read.has(notice.id),
      }));
    },
    async markRead(ids) {
      const next = [...new Set([...readIds(), ...ids])];
      const mine = key();
      try {
        storage().setItem(mine, JSON.stringify(next));
      } catch {
        throw new AppError('storage');
      }
    },
  };
}
