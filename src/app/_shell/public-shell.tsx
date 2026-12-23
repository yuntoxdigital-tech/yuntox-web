import type { ReactNode } from 'react';
import { Header } from './public-header';
import { Footer } from './public-footer';

export const PublicShell = ({ children }: { children: ReactNode }) => (
  <>
    <Header />
    <main id="content">{children}</main>
    <Footer />
  </>
);
