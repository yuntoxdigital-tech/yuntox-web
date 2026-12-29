'use client';

import { useState } from 'react';
import type { LoanTerms } from '@/shared/domain/loan';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Dialog } from '@/shared/ui/dialog';
import { useStartAgreement } from './use-start-agreement';

/** "Quiero formalizar" first asks on which side of the loan the person is. */
export function FormalizeCard({ terms }: { terms: LoanTerms }) {
  const startAgreement = useStartAgreement();
  const [isAsking, setIsAsking] = useState(false);
  return (
    <Card
      title="¿Quieres formalizarlo?"
      description="Conservamos los datos de este cálculo. Solo falta la otra persona y los respaldos."
    >
      <Button variant="secondary" fullWidth onClick={() => setIsAsking(true)}>
        Quiero formalizar
      </Button>
      <Dialog isOpen={isAsking} title="¿Vas a prestar o a pedir prestado?" onClose={() => setIsAsking(false)}>
        <div className="flex flex-col gap-3">
          <Button onClick={() => startAgreement(terms, 'lender')}>Voy a prestar</Button>
          <Button variant="secondary" onClick={() => startAgreement(terms, 'borrower')}>
            Voy a pedir prestado
          </Button>
        </div>
      </Dialog>
    </Card>
  );
}
