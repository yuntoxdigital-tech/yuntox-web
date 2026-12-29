import { appearance, type Appearance } from './button-appearance';

/** A main action that happens on another site, in a new tab. */
export const ExternalButtonLink = ({ href, children, ...look }: Appearance & { href: string }) => (
  <a href={href} target="_blank" rel="noreferrer" className={appearance(look)}>
    {children}
  </a>
);
