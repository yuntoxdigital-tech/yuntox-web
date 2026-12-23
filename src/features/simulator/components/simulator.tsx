'use client';

import { useRouter } from 'next/navigation';
import { ROUTES } from '@/shared/config/routes';
import type { LoanTerms } from '@/shared/domain/loan';
import type { IsoDate } from '@/shared/lib/dates';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { saveLoanDraft } from '../data/loan-draft';
import type { CalculatorType } from '../domain/loan-form';
import { LoanCalculator } from './loan-calculator';

interface SimulatorProps {
  today: IsoDate;
  initialType: CalculatorType;
}

export function Simulator({ today, initialType }: SimulatorProps) {
  const router = useRouter();
  const formalize = (terms: LoanTerms, role: 'lender' | 'borrower') => {
    saveLoanDraft(terms);
    router.push(ROUTES.newAgreement({ role, source: 'simulation' }));
  };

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
            <Button variant="accent" onClick={() => formalize(terms, 'lender')}>
              Voy a prestar
            </Button>
            <Button variant="secondary" onClick={() => formalize(terms, 'borrower')}>
              Voy a pedir prestado
            </Button>
          </div>
        </Card>
      )}
    />
  );
}
