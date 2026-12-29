'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Notice } from '../domain/notices';
import { noticeRepository } from './notice-repository';

const NOTICES_KEY = ['notices'] as const;

/** Read again on each screen: what causes a notice happens in other accounts. */
export const useNotices = () =>
  useQuery({
    queryKey: NOTICES_KEY,
    queryFn: ({ signal }) => noticeRepository.list(signal),
    staleTime: 0,
  });

export function useMarkRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids: readonly string[]) => noticeRepository.markRead(ids),
    onMutate: (ids) =>
      queryClient.setQueryData<Notice[]>(NOTICES_KEY, (notices) =>
        notices?.map((notice) => (ids.includes(notice.id) ? { ...notice, isRead: true } : notice)),
      ),
    onSettled: () => queryClient.invalidateQueries({ queryKey: NOTICES_KEY }),
  });
}
