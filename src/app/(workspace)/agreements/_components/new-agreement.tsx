'use client';

import { PageHeader } from '@/shared/ui/page-header';
import { ProgressBar } from '@/shared/ui/progress-bar';
import { type NewAgreementProps, NewAgreementForm } from './new-agreement-form';

export const NewAgreement = (props: NewAgreementProps) => (
  <>
    <PageHeader
      title={props.isQuick ? 'Crea un pagaré digital' : 'Crear acuerdo'}
      description="Define las condiciones y calcula los pagos. Nada se comparte hasta que lo decidas."
    />
    <div className="mb-6">
      <ProgressBar label="Paso 1 de 3 · Condiciones" value={1} max={3} />
    </div>
    <NewAgreementForm {...props} />
  </>
);
