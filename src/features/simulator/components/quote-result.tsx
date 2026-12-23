'use client';

import { Download } from 'lucide-react';
import Image from 'next/image';
import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { displayName, type LoanQuote } from '@/shared/domain/loan';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { InstallmentTable } from '@/shared/ui/installment-table';
import { LoanConditions, LoanTotal } from '@/shared/ui/loan-summary';
import { downloadSimulationPdf } from '../data/simulation-pdf';

const EmptyResult = () => (
  <div className="flex flex-col items-center rounded-card border border-dashed border-violet px-6 py-12 text-center">
    <Image src="/illustrations/onboarding-calculator.svg" alt="" width={200} height={150} unoptimized />
    <h2 className="mt-3 text-lg font-extrabold">Tu tabla de pagos</h2>
    <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
      Configura los datos y presiona Calcular para conocer el total, cada cuota y el saldo restante.
    </p>
  </div>
);

export function QuoteResult({ quote, children }: { quote: LoanQuote | null; children: ReactNode }) {
  const [isExporting, setIsExporting] = useState(false);
  if (!quote) return <EmptyResult />;

  const exportPdf = async () => {
    setIsExporting(true);
    try {
      await downloadSimulationPdf(quote);
    } catch {
      toast.error('No se pudo exportar el PDF. Inténtalo de nuevo.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <LoanTotal quote={quote} />
      {children}
      <Card title={displayName(quote.terms)}>
        <LoanConditions quote={quote} />
        <div className="mt-5">
          <InstallmentTable key={JSON.stringify(quote.terms)} quote={quote} />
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
