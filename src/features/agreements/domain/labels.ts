import type { SigningParty } from '@/shared/domain/signing';
import { isSafeguard, SAFEGUARDS } from './safeguards';
import type { AgreementEvent, AgreementRole, AgreementStatus, PaymentMethod } from './types';
import type { CommandType } from './lifecycle';

export const ROLE_LABELS: Record<AgreementRole, string> = {
  lender: 'Prestamista',
  borrower: 'Prestatario',
  guarantor: 'Aval',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  waived: 'Sin cobro',
  card: 'Tarjeta de crédito o débito',
  spei: 'Transferencia SPEI',
  oxxo: 'Efectivo en OXXO',
};

export const PARTY_LABELS: Record<SigningParty, string> = {
  creator: 'Tú',
  counterparty: 'Contraparte',
  guarantor: 'Aval',
};

interface StatusCopy {
  readonly label: string;
  readonly summary: string;
  readonly guidance: string;
}

export const STATUS_COPY: Record<AgreementStatus, StatusCopy> = {
  draft: {
    label: 'Borrador',
    summary: 'Pendiente de envío',
    guidance: 'Completa las condiciones y compártelas. Aún no se ha enviado.',
  },
  sent: {
    label: 'Creado',
    summary: 'Enviado, espera aceptación',
    guidance: 'Cuando la contraparte acepte la propuesta podrás continuar con la formalización.',
  },
  adjustmentsRequested: {
    label: 'En ajustes',
    summary: 'La contraparte pidió cambios',
    guidance: 'Acuerda los cambios, modifica las condiciones y reenvíalas. La versión anterior se conserva.',
  },
  accepted: {
    label: 'Aceptado',
    summary: 'Condiciones aceptadas, falta formalizar',
    guidance: 'Revisa los requisitos y el costo antes de formalizar.',
  },
  formalized: {
    label: 'Formalizado',
    summary: 'Firmas completas, espera la entrega del dinero',
    guidance: 'Confirma la entrega del dinero para activar el calendario de pagos.',
  },
  active: {
    label: 'Activo',
    summary: 'Préstamo en curso',
    guidance: 'Registra cada cuota en Seguimiento de pagos cuando se pague.',
  },
  late: {
    label: 'Con atraso',
    summary: 'Hay un pago vencido',
    guidance: 'Cuando se pague, registra la cuota en Seguimiento de pagos. No se agregan penalizaciones.',
  },
  settled: {
    label: 'Liquidado',
    summary: 'Todos los pagos registrados',
    guidance: 'El préstamo quedó pagado. Puedes descargar la constancia.',
  },
  declined: {
    label: 'No aceptado',
    summary: 'La contraparte no aceptó',
    guidance: 'La propuesta quedó cerrada. Puedes crear otra a partir de estos datos.',
  },
  cancelled: {
    label: 'Cancelado',
    summary: 'Cancelado antes de formalizar',
    guidance: 'El registro se conserva solo para consulta.',
  },
};

/** Subjects are free text in the API's answer, so an unknown one is left out instead of failing. */
const labelIn = (labels: Readonly<Record<string, string>>, key = ''): string =>
  Object.hasOwn(labels, key) ? `: ${labels[key]}` : '';
const safeguardLabel = (id = ''): string => (isSafeguard(id) ? `: ${SAFEGUARDS[id].label}` : '');

const EVENT_LABELS: Record<CommandType, (subject?: string) => string> = {
  chooseSafeguards: () => 'Respaldos actualizados',
  changeTerms: () => 'Condiciones modificadas',
  send: () => 'Propuesta enviada',
  accept: () => 'La contraparte aceptó',
  requestAdjustments: () => 'La contraparte pidió ajustes',
  decline: () => 'La contraparte no aceptó',
  cancel: () => 'Acuerdo cancelado',
  submitEvidence: (id) => `Recibido${safeguardLabel(id)}`,
  verifyEvidence: (id) => `Revisado${safeguardLabel(id)}`,
  inviteGuarantor: () => 'Aval invitado',
  confirmGuarantor: () => 'El aval aceptó participar',
  payFee: (method) =>
    method === 'waived' ? 'Servicio sin cobro' : `Servicio pagado${labelIn(PAYMENT_METHOD_LABELS, method)}`,
  sign: (party) => `Firma registrada${labelIn(PARTY_LABELS, party)}`,
  formalize: () => 'Acuerdo formalizado',
  confirmDisbursement: () => 'Entrega del dinero confirmada',
  markLate: () => 'Cuota marcada con atraso',
  registerPayment: (number) => (number ? `Cuota ${number} registrada` : 'Cuota registrada'),
};

export const describeEvent = ({ type, subject }: AgreementEvent): string =>
  Object.hasOwn(EVENT_LABELS, type)
    ? EVENT_LABELS[type as CommandType](subject)
    : 'Actualización del acuerdo';
