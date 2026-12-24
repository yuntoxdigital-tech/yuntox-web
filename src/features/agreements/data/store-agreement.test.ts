import { QueryClient } from '@tanstack/react-query';
import { expect, it } from 'vitest';
import { buildExampleAgreements } from './example-agreements';
import { detailKey, storeAgreement } from './store-agreement';

it('keeps the answer of an operation when an older read arrives later', async () => {
  const [before] = buildExampleAgreements(new Date('2026-12-23T18:00:00.000Z'));
  if (!before) throw new Error('Missing examples');
  const after = { ...before, status: 'settled' as const };
  const queryKey = detailKey(before.folio);
  const queryClient = new QueryClient();
  queryClient.setQueryData(queryKey, before);

  const slow = Promise.withResolvers<typeof before>();
  const read = queryClient.fetchQuery({ queryKey, queryFn: () => slow.promise }).catch(() => undefined);
  await storeAgreement(queryClient, after);
  slow.resolve(before);
  await read;
  expect(queryClient.getQueryData(queryKey)).toEqual(after);
});
