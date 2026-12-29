'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';

export type EditStep = 1 | 2 | 3;

/**
 * The step lives in the address, so the back button goes to the previous one. Nothing opens before the
 * data it needs exists.
 */
export function useEditStep(hasTerms: boolean, hasProtection: boolean) {
  const wanted = Number(useSearchParams().get('step'));
  const reachable: EditStep = hasProtection ? 3 : 2;
  const step: EditStep = hasTerms && wanted >= 2 ? (Math.min(wanted, reachable) as EditStep) : 1;

  const container = useRef<HTMLDivElement>(null);
  const shownStep = useRef(step);
  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    window.scrollTo(0, 0);
    container.current?.focus({ preventScroll: true });
  }, [step]);

  return {
    step,
    container,
    goTo: (next: EditStep) => window.history.pushState(null, '', `?step=${next}`),
    goBack: () => window.history.back(),
  };
}
