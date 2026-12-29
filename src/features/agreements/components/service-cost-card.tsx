import { Card } from '@/shared/ui/card';
import { isReinforced, type SafeguardId } from '../domain/safeguards';
import { FeeBreakdown } from './fee-breakdown';

interface ServiceCostCardProps {
  principalCents: number;
  safeguards: readonly SafeguardId[];
  description?: string;
}

export const ServiceCostCard = ({
  description = 'Se paga solo si ambas partes deciden formalizar.',
  ...fee
}: ServiceCostCardProps) =>
  isReinforced(fee.safeguards) ? (
    <Card title="Costo del servicio" description={description}>
      <FeeBreakdown {...fee} />
    </Card>
  ) : null;
