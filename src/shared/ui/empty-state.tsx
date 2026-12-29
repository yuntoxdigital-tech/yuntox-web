import type { LucideIcon } from 'lucide-react';
import Image from 'next/image';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  title: string;
  description: string;
  illustration?: 'empty-agreements' | 'onboarding-calculator';
  /** Instead of the illustration, when this says more about what is missing. */
  icon?: LucideIcon;
  action?: ReactNode;
  /** When it is all the page has, its title is the main heading. */
  isPage?: boolean;
}

export const EmptyState = ({
  title,
  description,
  illustration = 'empty-agreements',
  icon: Icon,
  action,
  isPage = false,
}: EmptyStateProps) => {
  const Heading = isPage ? 'h1' : 'h2';
  return (
    <div className="flex flex-col items-center rounded-card border border-line bg-white px-[min(1.5rem,4vw)] py-10 text-center">
      {Icon ? (
        <span className="grid size-16 place-items-center rounded-full bg-field text-primary">
          <Icon aria-hidden className="size-8" />
        </span>
      ) : (
        <Image src={`/illustrations/${illustration}.svg`} alt="" width={200} height={150} unoptimized />
      )}
      {/* With very large text it grows less, so that no word is cut in two. */}
      <Heading className="mt-2 text-[length:min(1.125rem,7vw)] leading-snug font-extrabold">{title}</Heading>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">{description}</p>
      {action ? <div className="mt-5 flex flex-wrap justify-center gap-3">{action}</div> : null}
    </div>
  );
};
