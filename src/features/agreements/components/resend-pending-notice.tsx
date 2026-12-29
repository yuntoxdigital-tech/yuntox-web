import { Notice } from '@/shared/ui/notice';
import { resendMemory, resendNotice } from '../data/resend-memory';
import { canShare } from '../domain/rules';
import type { Agreement } from '../domain/types';

export function ResendPendingNotice({ agreement }: { agreement: Agreement }) {
  const isPending = agreement.status === 'sent' && canShare(agreement) && resendMemory.isPending(agreement);
  return isPending ? <Notice tone="warning">{resendNotice(agreement.version)}</Notice> : null;
}
