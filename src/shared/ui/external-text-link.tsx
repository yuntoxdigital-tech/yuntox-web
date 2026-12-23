import type { ReactNode } from 'react';
import { STYLE } from './link-style';

export const ExternalTextLink = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer" className={STYLE}>
    {children}
  </a>
);
