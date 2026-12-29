import { Ban, CircleCheck, Clock, PencilLine, type LucideIcon } from 'lucide-react';
import Image from 'next/image';
import { Badge, type BadgeTone } from '@/shared/ui/badge';
import type { AgreementResult } from '../domain/stage';

const LOOKS: Record<AgreementResult, { tone: BadgeTone; icon: LucideIcon; illustration: string }> = {
  accepted: { tone: 'success', icon: CircleCheck, illustration: 'result-accepted' },
  adjustments: { tone: 'accent', icon: PencilLine, illustration: 'result-adjustments' },
  declined: { tone: 'neutral', icon: Ban, illustration: 'result-declined' },
  cancelled: { tone: 'neutral', icon: Ban, illustration: 'result-expired' },
  expired: { tone: 'neutral', icon: Clock, illustration: 'result-expired' },
  unpaid: { tone: 'neutral', icon: Clock, illustration: 'result-expired' },
};

interface ResultHeaderProps {
  result: AgreementResult;
  label: string;
  title: string;
  text: string;
}

/** The outcome, centered: its label, a drawing, what happened and what it means. */
export function ResultHeader({ result, label, title, text }: ResultHeaderProps) {
  const { tone, icon, illustration } = LOOKS[result];
  return (
    <header className="mb-6 flex flex-col items-center text-center">
      <Badge tone={tone} icon={icon}>
        {label}
      </Badge>
      <Image src={`/illustrations/${illustration}.svg`} alt="" width={176} height={176} unoptimized />
      {result === 'accepted' ? (
        <Badge tone="success" icon={CircleCheck}>
          Confirmado
        </Badge>
      ) : null}
      <h1 className="mt-3 max-w-full text-[min(1.5rem,11vw)] font-extrabold tracking-tight text-navy sm:text-3xl">
        {title}
      </h1>
      <p className="mt-2 max-w-full leading-relaxed wrap-anywhere text-muted">{text}</p>
    </header>
  );
}
