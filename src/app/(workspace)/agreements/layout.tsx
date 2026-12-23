import type { ReactNode } from 'react';
import { BrowserOnly } from '@/shared/ui/browser-only';

/** Every agreement screen starts from data of this browser. */
const AgreementsLayout = ({ children }: { children: ReactNode }) => <BrowserOnly>{children}</BrowserOnly>;

export default AgreementsLayout;
