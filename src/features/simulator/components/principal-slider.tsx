'use client';

import { useFormContext, useWatch } from 'react-hook-form';
import { LOAN_LIMITS } from '@/shared/domain/loan';
import { formatMoney, formatShortMoney, parseMoney, toAmountInput } from '@/shared/lib/money';
import type { LoanFormValues } from '../domain/loan-form-values';

const { min, max } = LOAN_LIMITS.principalCents;
/** One hundred pesos. */
const STEP_CENTS = 10_000;

/** Moves the amount field, which stays the value that counts and accepts any figure in range. */
export function PrincipalSlider() {
  const { setValue, formState } = useFormContext<LoanFormValues>();
  const principal = useWatch<LoanFormValues, 'principal'>({ name: 'principal' });
  const written = parseMoney(principal);
  // The thumb stays inside the track, but what is announced is what is written.
  const cents = Math.min(max, Math.max(min, written ?? min));

  return (
    <div>
      <input
        type="range"
        aria-label="Ajustar monto con deslizador"
        aria-valuetext={written === null ? 'Sin monto' : formatMoney(written)}
        min={min / 100}
        max={max / 100}
        step={STEP_CENTS / 100}
        value={cents / 100}
        onChange={(event) =>
          setValue('principal', toAmountInput(event.target.valueAsNumber * 100), {
            shouldValidate: formState.isSubmitted,
          })
        }
        className="h-11 w-full cursor-pointer accent-primary"
      />
      <p aria-hidden className="flex flex-wrap justify-between gap-x-3 text-xs text-muted tabular-nums">
        <span>{formatShortMoney(min)}</span>
        <span className="font-semibold text-primary">Desliza para elegir</span>
        <span>{formatShortMoney(max)}</span>
      </p>
    </div>
  );
}
