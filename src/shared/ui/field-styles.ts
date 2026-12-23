'use client';

import { type ComponentProps, type ReactNode } from 'react';
import { classNames } from '@/shared/lib/class-names';

const CONTROL =
  'w-full min-h-12 rounded-control border bg-white px-3.5 py-2.5 text-base transition-colors placeholder:text-muted [&[readonly]]:bg-field';

export const controlClass = (hasError: boolean) =>
  classNames(CONTROL, hasError ? 'border-danger' : 'border-control');

export interface FieldText {
  label: string;
  hint?: ReactNode;
  error?: string | undefined;
}

export type NativeProps<Element extends 'input' | 'select'> = Omit<
  ComponentProps<Element>,
  'id' | 'className'
>;
