import { currentDemoAccount } from '@/shared/http/demo-account';
import type { PaymentRepository } from '../domain/payment';
import { createDemoPaymentRepository } from './demo-payment-repository';
import { httpPaymentRepository } from './http-payment-repository';

/** Also used by the simulated provider page, which only exists in the demo. */
export const demoPaymentRepository = /* @__PURE__ */ createDemoPaymentRepository(
  () => window.localStorage,
  currentDemoAccount,
);

export const paymentRepository: PaymentRepository =
  process.env.NEXT_PUBLIC_API_MODE !== 'http' ? demoPaymentRepository : httpPaymentRepository;
