'use client';

import { StepProgress } from '@/features/agreements/components/step-progress';
import { PageHeader } from '@/shared/ui/page-header';
import { type NewAgreementProps, NewAgreementForm } from './new-agreement-form';

export const NewAgreement = (props: NewAgreementProps) => (
  <>
    <PageHeader
      title={props.isQuick ? 'Crea un pagaré digital' : 'Crear acuerdo'}
      description="Define las condiciones y calcula los pagos. Nada se comparte hasta que lo decidas."
    />
    <StepProgress step="Condiciones" />
    <NewAgreementForm {...props} />
  </>
);
