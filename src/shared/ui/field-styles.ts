import { type ComponentProps, type ReactNode } from 'react';
import { classNames } from '@/shared/lib/class-names';

const CONTROL =
  'w-full min-h-12 rounded-control border bg-white px-[min(0.875rem,4vw)] py-2.5 text-base transition-colors placeholder:text-muted [&[readonly]]:bg-field';

const borderOf = (hasError: boolean, isModified: boolean): string => {
  if (hasError) return 'border-danger';
  return isModified ? 'border-2 border-accent-strong' : 'border-control';
};

export const controlClass = (hasError: boolean, isModified = false) =>
  classNames(CONTROL, borderOf(hasError, isModified));

export interface FieldText {
  label: string;
  /** Still read by screen readers, when the placeholder and an icon already say it. */
  isLabelHidden?: boolean;
  hint?: ReactNode;
  error?: string | undefined;
  /** Differs from the version being corrected. */
  isModified?: boolean | undefined;
}

export type NativeProps<Element extends 'input' | 'select'> = Omit<
  ComponentProps<Element>,
  'id' | 'className'
>;
