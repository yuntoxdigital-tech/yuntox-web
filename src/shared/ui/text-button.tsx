import type { ComponentProps } from 'react';
import { classNames } from '@/shared/lib/class-names';
import { STYLE } from './link-style';

/** Looks like a link but acts on this page, for example opening a dialog. */
export const TextButton = ({
  isDestructive,
  ...props
}: Omit<ComponentProps<'button'>, 'className' | 'type'> & { isDestructive?: boolean }) => (
  <button
    type="button"
    className={classNames(STYLE, isDestructive && 'text-danger! hover:text-danger!')}
    {...props}
  />
);
