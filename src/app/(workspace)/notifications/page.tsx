import type { Metadata } from 'next';
import { NoticeCenter } from '@/features/agreements/components/notice-center';
import { BrowserOnly } from '@/shared/ui/browser-only';

export const metadata: Metadata = { title: 'Avisos' };

export default function NotificationsPage() {
  return (
    <BrowserOnly>
      <NoticeCenter />
    </BrowserOnly>
  );
}
