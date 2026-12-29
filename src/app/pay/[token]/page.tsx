import { PaymentPage } from '@/features/agreements/components/payment-page';
import { BrowserOnly } from '@/shared/ui/browser-only';

const RETURNS = { exito: 'success', rechazado: 'failed' } as const;

export default async function PayPage({ params, searchParams }: PageProps<'/pay/[token]'>) {
  const { token } = await params;
  const { estado } = await searchParams;
  const cameBack = estado === 'exito' || estado === 'rechazado' ? RETURNS[estado] : null;
  return (
    <BrowserOnly>
      <PaymentPage token={token} cameBack={cameBack} />
    </BrowserOnly>
  );
}
