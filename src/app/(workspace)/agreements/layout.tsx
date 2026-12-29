import type { ReactNode } from 'react';
import { BrowserOnly } from '@/shared/ui/browser-only';
import { SharerProvider } from '../../_sharer/sharer-provider';

/** Every agreement screen starts from data of this browser. */
const AgreementsLayout = ({ children }: { children: ReactNode }) => (
  <BrowserOnly>
    <SharerProvider>{children}</SharerProvider>
  </BrowserOnly>
);

export default AgreementsLayout;
