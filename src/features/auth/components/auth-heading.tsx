import type { ReactNode } from 'react';

export const AuthHeading = ({ title, children }: { title: string; children: ReactNode }) => (
  <header className="mb-6">
    <h1 className="text-[min(1.5rem,11vw)] font-extrabold tracking-tight text-navy sm:text-3xl">{title}</h1>
    <p className="mt-2 leading-relaxed text-muted">{children}</p>
  </header>
);
