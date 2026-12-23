'use client';

import { EmptyState } from '@/shared/ui/empty-state';

export const EmptyResult = () => (
  <EmptyState
    illustration="onboarding-calculator"
    title="Tu tabla de pagos"
    description="Configura los datos y presiona Calcular para conocer el total, cada cuota y el saldo restante."
  />
);
