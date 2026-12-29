import { notFound } from 'next/navigation';
import { DemoCheckout } from '@/features/agreements/components/demo-checkout';
import { IS_DEMO } from '@/shared/config/env';
import { BrowserOnly } from '@/shared/ui/browser-only';

export default async function CheckoutPage({ params }: PageProps<'/pay/[token]/checkout'>) {
  if (!IS_DEMO) notFound();
  const { token } = await params;
  return (
    <BrowserOnly>
      <DemoCheckout token={token} />
    </BrowserOnly>
  );
}
