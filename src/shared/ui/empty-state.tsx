import Image from 'next/image';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export const EmptyState = ({ title, description, action }: EmptyStateProps) => (
  <div className="flex flex-col items-center rounded-card bg-field px-6 py-10 text-center">
    <Image src="/illustrations/empty-agreements.svg" alt="" width={200} height={150} unoptimized />
    <h2 className="mt-2 text-lg font-extrabold">{title}</h2>
    <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">{description}</p>
    {action ? <div className="mt-5 flex flex-wrap justify-center gap-3">{action}</div> : null}
  </div>
);
