import type { PaymentState } from '../domain/payment';
import { PAYMENT_DAYS } from '../domain/rules';

export type PaymentReturn = 'success' | 'failed' | null;

export const PAYMENT_TEXTS: Record<PaymentState, { title: string; description: string }> = {
  pending: {
    title: 'Formaliza tu acuerdo',
    description: 'Paga el servicio para generar los documentos y activar la firma electrónica.',
  },
  processing: {
    title: 'Estamos confirmando tu pago',
    description: 'Puede tardar. No pagues de nuevo: esta página se actualiza sola.',
  },
  paid: {
    title: 'Este acuerdo ya está pagado',
    description: 'No tienes que hacer nada más aquí. Sigue el avance desde tu acuerdo.',
  },
  expired: {
    title: 'Esta liga de pago venció',
    description: `Pasaron ${PAYMENT_DAYS} días sin pago y el acuerdo se canceló, sin registros negativos.`,
  },
  cancelled: { title: 'Este acuerdo se canceló', description: 'No hay nada que pagar.' },
  invalid: {
    title: 'Esta liga no es válida',
    description: 'Revisa que esté completa o ábrela de nuevo desde tu acuerdo.',
  },
};

/** Who just paid is told so: "already paid" is for who opens a used link. */
export const paymentHeading = (state: PaymentState, cameBack: PaymentReturn) =>
  state === 'paid' && cameBack === 'success'
    ? { ...PAYMENT_TEXTS.paid, title: 'Recibimos tu pago' }
    : PAYMENT_TEXTS[state];
