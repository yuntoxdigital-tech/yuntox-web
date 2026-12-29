'use client';

import { FileDown } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { notify } from '@/shared/ui/notify';
import { displayName, type LoanQuote } from '@/shared/domain/loan';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { InstallmentTable } from '@/shared/ui/installment-table';
import { LoanConditions } from '@/shared/ui/loan-conditions';
import { downloadSimulationPdf } from '../data/simulation-pdf';
import { EmptyResult } from './empty-result';

interface QuoteResultProps {
  quote: LoanQuote | null;
  /** Where moving forward is the main action, exporting is not. */
  isExportSecondary?: boolean | undefined;
  children: ReactNode;
}

export function QuoteResult({ quote, isExportSecondary, children }: QuoteResultProps) {
  const [isExporting, setIsExporting] = useState(false);
  if (!quote) return <EmptyResult />;

  const exportPdf = async () => {
    setIsExporting(true);
    try {
      await downloadSimulationPdf(quote);
    } catch {
      notify('error', 'No se pudo exportar el PDF. Inténtalo de nuevo.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card title={displayName(quote.terms)}>
        <LoanConditions quote={quote} />
        <div className="mt-5">
          <InstallmentTable quote={quote} />
        </div>
        <div className="mt-5 border-t border-line pt-5">
          <Button
            fullWidth
            variant={isExportSecondary ? 'secondary' : 'primary'}
            icon={FileDown}
            isLoading={isExporting}
            onClick={() => void exportPdf()}
          >
            Exportar PDF
          </Button>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Es una simulación: no es contrato ni pagaré, y no tiene carácter vinculante.
          </p>
        </div>
      </Card>
      {children}
    </div>
  );
}
