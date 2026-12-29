'use client';

import { useMemo } from 'react';
import type { IsoDate } from '@/shared/lib/dates';
import { readSimulatorForm, saveSimulatorForm } from '../data/loan-draft';
import {
  calculatorTypeFor,
  defaultFormValues,
  type CalculatorType,
  type LoanFormValues,
} from '../domain/loan-form-values';
import { FormalizeCard } from './formalize-card';
import { LoanCalculator } from './loan-calculator';

interface SimulatorProps {
  today: IsoDate;
  /** The calculator named in the address. */
  requestedType: CalculatorType | undefined;
}

export function Simulator({ today, requestedType }: SimulatorProps) {
  const memory = useMemo(
    () => ({
      // The address follows the person's choice, so reloading or going back does not undo it.
      save: (values: LoanFormValues) => {
        saveSimulatorForm(values);
        const url = new URL(window.location.href);
        if (!url.searchParams.has('type')) return;
        url.searchParams.set('type', calculatorTypeFor(values.method));
        window.history.replaceState(null, '', url);
      },
      // Read from the address and not from the server props, which can be older than it.
      read: () => {
        const values = readSimulatorForm();
        const requested = new URL(window.location.href).searchParams.get('type');
        if (!values || (requested !== 'popular' && requested !== 'financial')) return values;
        if (calculatorTypeFor(values.method) === requested) return values;
        return { ...values, method: defaultFormValues(requested, today).method };
      },
    }),
    [today],
  );

  return (
    <LoanCalculator
      today={today}
      initialType={requestedType ?? 'popular'}
      memory={memory}
      renderActions={({ terms }) => <FormalizeCard terms={terms} />}
    />
  );
}
