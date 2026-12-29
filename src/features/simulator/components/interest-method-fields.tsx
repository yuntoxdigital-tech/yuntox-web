'use client';

import { useFormContext } from 'react-hook-form';
import { ChoiceGroup } from '@/shared/ui/choice-group';
import type { LoanFormValues } from '../domain/loan-form-values';

/** Simple or compound, each explained before choosing. */
export function InterestMethodFields() {
  const { register } = useFormContext<LoanFormValues>();
  return (
    <ChoiceGroup
      legend="Elige tipo de interés"
      variant="cards"
      options={{ simple: 'Simple', compound: 'Compuesto' }}
      descriptions={{
        simple: 'Se calcula siempre sobre el monto inicial.',
        compound: 'Se calcula sobre lo que falta por pagar en cada cuota.',
      }}
      {...register('method')}
    />
  );
}
