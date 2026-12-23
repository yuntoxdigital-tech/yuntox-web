'use client';

import type { IsoDate } from '@/shared/lib/dates';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import type { CalculatorType } from '../domain/loan-form-values';
import { LoanCalculator } from './loan-calculator';
import { useStartAgreement } from './use-start-agreement';

interface SimulatorProps {
  today: IsoDate;
  initialType: CalculatorType;
}

export function Simulator({ today, initialType }: SimulatorProps) {
  const startAgreement = useStartAgreement();

  return (
    <LoanCalculator
      today={today}
      initialType={initialType}
      renderActions={({ terms }) => (
        <Card
          title="¿Quieres formalizarlo?"
          description="Conservamos los datos de este cálculo. Solo falta la otra persona y los respaldos."
        >
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={() => startAgreement(terms, 'lender')}>
              Voy a prestar
            </Button>
            <Button variant="secondary" onClick={() => startAgreement(terms, 'borrower')}>
              Voy a pedir prestado
            </Button>
          </div>
        </Card>
      )}
    />
  );
}
