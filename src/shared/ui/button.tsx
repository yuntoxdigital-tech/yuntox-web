import { LoaderCircle } from 'lucide-react';
import type { ComponentProps } from 'react';
import { type Appearance, appearance } from './button-appearance';

interface ButtonProps extends Appearance, Omit<ComponentProps<'button'>, 'children' | 'className'> {
  isLoading?: boolean;
}

export function Button({
  variant,
  icon: Icon,
  fullWidth,
  isLoading = false,
  disabled,
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={appearance({ variant, fullWidth })}
      {...props}
    >
      {isLoading ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : null}
      {Icon && !isLoading ? <Icon aria-hidden className="size-4 shrink-0" /> : null}
      {children}
    </button>
  );
}
