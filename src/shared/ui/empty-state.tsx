import Image from 'next/image';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  title: string;
  description: string;
  illustration?: 'empty-agreements' | 'onboarding-calculator';
  action?: ReactNode;
  /** When it is all the page has, its title is the main heading. */
  isPage?: boolean;
}

export const EmptyState = ({
  title,
  description,
  illustration = 'empty-agreements',
  action,
  isPage = false,
}: EmptyStateProps) => {
  const Heading = isPage ? 'h1' : 'h2';
  return (
    <div className="flex flex-col items-center rounded-card border border-line bg-white px-6 py-10 text-center">
      <Image src={`/illustrations/${illustration}.svg`} alt="" width={200} height={150} unoptimized />
      <Heading className="mt-2 text-lg font-extrabold">{title}</Heading>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">{description}</p>
      {action ? <div className="mt-5 flex flex-wrap justify-center gap-3">{action}</div> : null}
    </div>
  );
};
