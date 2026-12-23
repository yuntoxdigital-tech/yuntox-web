import { type LucideIcon } from 'lucide-react';
import type { ComponentProps } from 'react';

interface IconButtonProps extends Omit<ComponentProps<'button'>, 'className' | 'aria-label'> {
  label: string;
  icon: LucideIcon;
}

export const IconButton = ({ label, icon: Icon, children, ...props }: IconButtonProps) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    className="relative grid size-11 shrink-0 place-items-center rounded-control text-muted transition-colors hover:bg-field active:bg-violet"
    {...props}
  >
    <Icon aria-hidden className="size-5" />
    {children}
  </button>
);
