import { z } from 'zod';
import { AppError } from '@/shared/http/app-error';
import {
  consentRecordSchema,
  demoConsentKey,
  LEGAL_DOCUMENTS,
  type ConsentRecord,
  type ConsentRepository,
} from '@/shared/domain/consent';

const storedSchema = z.array(consentRecordSchema);

export function createDemoConsentRepository(
  storage: () => Pick<Storage, 'getItem' | 'setItem'>,
  account: () => string,
): ConsentRepository {
  const key = () => demoConsentKey(account());
  const load = async () => {
    const mine = key();
    try {
      return storedSchema.parse(JSON.parse(storage().getItem(mine) ?? '[]'));
    } catch {
      throw new AppError('storage');
    }
  };
  const save = (records: ConsentRecord[]) => {
    const mine = key();
    try {
      storage().setItem(mine, JSON.stringify(records));
    } catch {
      throw new AppError('storage');
    }
    return records;
  };
  return {
    load,
    async revoke(document) {
      const revokedAt = new Date().toISOString();
      const records = await load();
      return save(
        records.map((record) =>
          record.document === document && !record.revokedAt ? { ...record, revokedAt } : record,
        ),
      );
    },
    async accept(documents) {
      const acceptedAt = new Date().toISOString();
      const records = [
        ...(await load()),
        ...documents.map((document) => ({
          document,
          version: LEGAL_DOCUMENTS[document].version,
          acceptedAt,
        })),
      ];
      return save(records);
    },
  };
}
