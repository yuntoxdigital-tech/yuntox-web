import { Card } from '@/shared/ui/card';
import type { SafeguardId } from '../domain/safeguards';
import { FeeBreakdown } from './fee-breakdown';

interface ServiceCostCardProps {
  principalCents: number;
  safeguards: readonly SafeguardId[];
  description?: string;
}

export const ServiceCostCard = ({
  description = 'Se paga solo si ambas partes deciden formalizar.',
  ...fee
}: ServiceCostCardProps) => (
  <Card title="Costo del servicio" description={description}>
    <FeeBreakdown {...fee} />
  </Card>
);
