import type { QueryClient } from '@tanstack/react-query';
import type { Agreement } from '../domain/types';

export const AGREEMENTS_KEY = ['agreements'] as const;
export const detailKey = (folio: string) => [...AGREEMENTS_KEY, folio] as const;

/** Shows the answer of an operation. A read that started before it would bring the previous state back. */
export async function storeAgreement(queryClient: QueryClient, agreement: Agreement): Promise<void> {
  const queryKey = detailKey(agreement.folio);
  await queryClient.cancelQueries({ queryKey });
  queryClient.setQueryData(queryKey, agreement);
  // Not awaited: the operation already succeeded, however long the list takes to reload.
  void queryClient.invalidateQueries({ queryKey: AGREEMENTS_KEY, exact: true });
}
