import type { ComponentProps } from 'react';
import { type Appearance, appearance } from './button-appearance';

interface ButtonProps extends Appearance, Omit<ComponentProps<'button'>, 'children' | 'className'> {
  /** Cannot be pressed again. What is happening is shown by the loader that covers the screen. */
  isLoading?: boolean;
}

export function Button({
  variant,
  icon: Icon,
  trailingIcon: TrailingIcon,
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
      {Icon ? <Icon aria-hidden className="size-4 shrink-0" /> : null}
      {children}
      {TrailingIcon ? <TrailingIcon aria-hidden className="size-4 shrink-0" /> : null}
    </button>
  );
}
