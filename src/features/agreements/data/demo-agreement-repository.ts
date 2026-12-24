import { z } from 'zod';
import { businessDate } from '@/shared/lib/dates';
import { AppError } from '@/shared/http/app-error';
import { applyCommand, createDraft } from '../domain/lifecycle';
import type { AgreementRepository } from '../domain/repository';
import { agreementSchema, type Agreement } from '../domain/types';
import { buildExampleAgreements } from './example-agreements';

const FIRST_FOLIO_NUMBER = 478;
const storedSchema = z.array(agreementSchema);

export interface DemoAgreementRepository extends AgreementRepository {
  addExamples(): Promise<void>;
  removeExamples(): Promise<void>;
}

const nextFolio = (agreements: Agreement[], year: string): string => {
  const prefix = `YTX-${year}-`;
  const numbers = agreements
    .filter(({ folio }) => folio.startsWith(prefix))
    .map(({ folio }) => Number(folio.slice(prefix.length)));
  return prefix + String(Math.max(FIRST_FOLIO_NUMBER - 1, ...numbers) + 1).padStart(5, '0');
};

/** Browser storage for fictional data: not encrypted, not shared between devices. */
export function createDemoAgreementRepository(
  storage: () => Pick<Storage, 'getItem' | 'setItem'>,
  account: () => string,
): DemoAgreementRepository {
  const foliosByKey = new Map<string, string>();
  const key = () => `yuntox.agreements.v4.${account()}`;

  const read = (): Agreement[] => {
    try {
      return storedSchema.parse(JSON.parse(storage().getItem(key()) ?? '[]'));
    } catch {
      // Failing here also prevents overwriting data that could not be read.
      throw new AppError('storage');
    }
  };

  const write = (agreements: Agreement[]): void => {
    try {
      storage().setItem(key(), JSON.stringify(agreements));
    } catch {
      throw new AppError('storage');
    }
  };

  const find = (agreements: Agreement[], folio: string): Agreement => {
    const agreement = agreements.find((candidate) => candidate.folio === folio);
    if (!agreement) throw new AppError('notFound');
    return agreement;
  };

  return {
    async list() {
      return read().sort((first, second) => second.createdAt.localeCompare(first.createdAt));
    },
    async get(folio) {
      return find(read(), folio);
    },
    async create(input, idempotencyKey) {
      const agreements = read();
      const repeated = agreements.find(({ folio }) => folio === foliosByKey.get(idempotencyKey));
      if (repeated) return repeated;
      const now = new Date();
      const agreement = createDraft(
        nextFolio(agreements, businessDate(now).slice(0, 4)),
        input,
        now.toISOString(),
      );
      write([...agreements, agreement]);
      foliosByKey.set(idempotencyKey, agreement.folio);
      return agreement;
    },
    async execute({ folio, version, updatedAt }, command) {
      const agreements = read();
      const current = find(agreements, folio);
      if (current.version !== version || current.updatedAt !== updatedAt)
        throw new AppError('conflict', 'stale-version');
      const result = applyCommand(current, command, new Date().toISOString());
      if (!result.ok) throw new AppError('conflict', 'command-not-allowed');
      write(agreements.map((agreement) => (agreement.folio === folio ? result.value : agreement)));
      return result.value;
    },
    async addExamples() {
      const own = read().filter(({ isExample }) => !isExample);
      write([...own, ...buildExampleAgreements(new Date())]);
    },
    async removeExamples() {
      write(read().filter(({ isExample }) => !isExample));
    },
  };
}
