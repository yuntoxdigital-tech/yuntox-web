import { ExternalLink } from 'lucide-react';
import { ExternalTextLink } from '@/shared/ui/external-text-link';

export const SourceLink = ({ href, label, about }: { href: string; label: string; about: string }) => (
  <ExternalTextLink href={href}>
    {label}
    <ExternalLink aria-hidden className="size-4" />
    <span className="sr-only">de {about}, en otra pestaña</span>
  </ExternalTextLink>
);
