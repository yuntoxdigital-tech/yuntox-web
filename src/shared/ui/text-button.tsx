import type { ComponentProps } from 'react';
import { STYLE } from './link-style';

/** Looks like a link but acts on this page, for example opening a dialog. */
export const TextButton = (props: Omit<ComponentProps<'button'>, 'className' | 'type'>) => (
  <button type="button" className={STYLE} {...props} />
);
