import {
  Ban,
  CircleCheck,
  CircleDot,
  FilePen,
  FileText,
  PencilLine,
  ShieldCheck,
  ThumbsUp,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react';
import { Badge, type BadgeTone } from '@/shared/ui/badge';
import { STATUS_LABELS } from '../domain/labels';
import type { AgreementStatus } from '../domain/types';

const STYLES: Record<AgreementStatus, [BadgeTone, LucideIcon]> = {
  draft: ['neutral', FilePen],
  sent: ['neutral', FileText],
  adjustmentsRequested: ['accent', PencilLine],
  accepted: ['info', ThumbsUp],
  formalized: ['primary', ShieldCheck],
  active: ['info', CircleDot],
  late: ['accent', TriangleAlert],
  settled: ['success', CircleCheck],
  declined: ['neutral', Ban],
  cancelled: ['neutral', Ban],
};

export const StatusBadge = ({ status }: { status: AgreementStatus }) => {
  const [tone, icon] = STYLES[status];
  return (
    <Badge tone={tone} icon={icon}>
      {STATUS_LABELS[status]}
    </Badge>
  );
};
