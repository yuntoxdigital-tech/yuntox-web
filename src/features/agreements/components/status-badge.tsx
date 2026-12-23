import { Badge, type BadgeTone } from '@/shared/ui/badge';
import { STATUS_COPY } from '../domain/labels';
import type { AgreementStatus } from '../domain/types';

const TONES: Record<AgreementStatus, BadgeTone> = {
  draft: 'neutral',
  sent: 'neutral',
  adjustmentsRequested: 'accent',
  accepted: 'primary',
  formalized: 'primary',
  active: 'success',
  late: 'accent',
  settled: 'success',
  declined: 'neutral',
  cancelled: 'neutral',
};

export const StatusBadge = ({ status }: { status: AgreementStatus }) => (
  <Badge tone={TONES[status]}>{STATUS_COPY[status].label}</Badge>
);
