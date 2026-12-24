'use client';

import { Download } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { displayName, type LoanQuote } from '@/shared/domain/loan';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { InstallmentTable } from '@/shared/ui/installment-table';
import { LoadingOverlay } from '@/shared/ui/loading-overlay';
import { LoanConditions } from '@/shared/ui/loan-conditions';
import { downloadSimulationPdf } from '../data/simulation-pdf';
import { EmptyResult } from './empty-result';

export function QuoteResult({ quote, children }: { quote: LoanQuote | null; children: ReactNode }) {
  const [isExporting, setIsExporting] = useState(false);
  if (!quote) return <EmptyResult />;

  const exportPdf = async () => {
    setIsExporting(true);
    try {
      await downloadSimulationPdf(quote);
      toast.success('PDF descargado.');
    } catch {
      toast.error('No se pudo exportar el PDF. Inténtalo de nuevo.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {children}
      <LoadingOverlay isOpen={isExporting} message="Preparando tu PDF…" />
      <Card title={displayName(quote.terms)}>
        <LoanConditions quote={quote} />
        <div className="mt-5">
          <InstallmentTable quote={quote} />
        </div>
        <div className="mt-5 border-t border-line pt-5">
          <Button
            variant="secondary"
            icon={Download}
            isLoading={isExporting}
            onClick={() => void exportPdf()}
          >
            Descargar PDF
          </Button>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Es una simulación: no es contrato ni pagaré, y no tiene carácter vinculante.
          </p>
        </div>
      </Card>
    </div>
  );
}
