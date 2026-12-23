import type { Metadata } from 'next';
import { ProtectionLevels } from './_components/protection-levels';
import { Steps } from './_components/steps';
import { Hero } from './_components/hero';
import { ClosingCall } from './_components/closing-call';

export const metadata: Metadata = { alternates: { canonical: '/' } };

/** The example uses today's date, so the page is rebuilt once a day. */
export const revalidate = 86_400;

const LandingPage = () => (
  <>
    <Hero />
    <Steps />
    <ProtectionLevels />
    <ClosingCall />
  </>
);

export default LandingPage;
