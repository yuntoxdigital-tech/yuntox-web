import { SIGNING_PARTIES, type SigningParty } from '@/shared/domain/signing';
import { creatorRole, nounOf, titled } from './noun';
import { isSafeguard, SAFEGUARDS } from './safeguards';
import { ownPartyOf } from './rules';
import { actorOf, roleOfEvent, STAGE_LABELS } from './stage';
import type { Agreement, AgreementEvent, AgreementRole, AgreementStatus, PaymentMethod } from './types';
import type { CommandType } from './lifecycle';
// Nothing is approved by hand anymore; the history of an older agreement still names it.
type PastCommandType = 'verifyEvidence';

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

export const STATUS_LABELS: Record<AgreementStatus, string> = {
  draft: STAGE_LABELS.created,
  sent: STAGE_LABELS.created,
  adjustmentsRequested: STAGE_LABELS.created,
  accepted: STAGE_LABELS.accepted,
  formalized: STAGE_LABELS.formalized,
  active: STAGE_LABELS.active,
  late: STAGE_LABELS.late,
  settled: STAGE_LABELS.settled,
  declined: STAGE_LABELS.cancelled,
  cancelled: STAGE_LABELS.cancelled,
};

type Viewer = Pick<Agreement, 'role' | 'isInitiator' | 'counterpartyName' | 'initiatorName' | 'lenderName'>;

/** The guarantor cannot tell which of the two parties lends. */
export const creatorRoleLabel = (viewer: Viewer): string | null => {
  const role = creatorRole(viewer);
  return role && ROLE_LABELS[role];
};

/** A party as the person looking knows them. */
export function partyLabel(party: SigningParty, viewer: Viewer): string {
  if (party === ownPartyOf(viewer)) return 'Tú';
  if (party === 'guarantor') return 'Aval';
  if (party === 'creator') return viewer.initiatorName ?? 'Quien inició el acuerdo';
  if (viewer.role !== 'guarantor') return viewer.isInitiator ? viewer.counterpartyName : 'Contraparte';
  // The guarantor knows both by name: whoever did not start is the one of the two that is not the initiator.
  return viewer.counterpartyName === viewer.initiatorName
    ? (viewer.lenderName ?? 'Contraparte')
    : viewer.counterpartyName;
}

/** Who did it. Old records do not say, so it follows from what was done. */
export function actorLabel({ type, subject, actor }: AgreementEvent, viewer: Viewer): string {
  if (actor === 'system') return 'YUNTOX';
  if (actor) return partyLabel(actor, viewer);
  // The guarantor cannot tell which party lends, so the side is named.
  const role = roleOfEvent(type);
  if (role && !creatorRole(viewer)) return ROLE_LABELS[role];
  return partyLabel(actorOf(viewer, type, subject), viewer);
}

/** Subjects are free text in the API's answer, so an unknown one is left out instead of failing. */
const labelIn = (labels: Readonly<Record<string, string>>, key = ''): string =>
  Object.hasOwn(labels, key) ? `: ${labels[key]}` : '';
const safeguardLabel = (id = ''): string => (isSafeguard(id) ? `: ${SAFEGUARDS[id].label}` : '');

/** What the other person did reads differently for who did it. */
const answer = (viewer: Viewer, own: string, theirs: string): string =>
  viewer.isInitiator || viewer.role === 'guarantor' ? theirs : own;

const EVENT_LABELS: Record<
  CommandType | PastCommandType | 'documentsComplete' | 'inviteGuarantor',
  (viewer: Viewer, subject?: string) => string
> = {
  chooseSafeguards: () => 'Respaldos actualizados',
  changeTerms: () => 'Condiciones modificadas',
  send: (viewer) => `${titled(nounOf(viewer))} ${viewer.isInitiator ? 'enviada' : 'compartida'}`,
  accept: (viewer) => answer(viewer, `Aceptaste la ${nounOf(viewer)}`, 'La contraparte aceptó'),
  requestAdjustments: (viewer) => answer(viewer, 'Pediste ajustes', 'La contraparte pidió ajustes'),
  decline: (viewer) => answer(viewer, `No aceptaste la ${nounOf(viewer)}`, 'La contraparte no aceptó'),
  cancel: () => 'Acuerdo cancelado',
  submitEvidence: (_, id) => `Recibido${safeguardLabel(id)}`,
  verifyEvidence: (_, id) => `Revisado${safeguardLabel(id)}`,
  rejectEvidence: (_, id) => `Rechazado${safeguardLabel(id)}`,
  withdrawEvidence: (_, id) => `Retirado${safeguardLabel(id)}`,
  documentsComplete: () => 'Documentación completa',
  startPayment: () => 'Pago en proceso',
  failPayment: () => 'El pago en proceso no se completó',
  resendGuarantorInvite: () => 'Invitación al aval reenviada',
  replaceGuarantor: () => 'Se propuso otro aval',
  acceptGuarantee: () => 'El aval aceptó participar',
  declineGuarantee: () => 'El aval no puede participar',
  submitGuarantorProof: () => 'El aval entregó sus datos',
  withdrawGuarantorProof: () => 'El aval retiró su comprobante',
  inviteGuarantor: () => 'Aval invitado',
  payFee: (_, method) =>
    method === 'waived' ? 'Servicio sin cobro' : `Servicio pagado${labelIn(PAYMENT_METHOD_LABELS, method)}`,
  sign: (viewer, subject) => {
    const party = SIGNING_PARTIES.find((candidate) => candidate === subject);
    if (!party) return 'Firma registrada';
    return party === ownPartyOf(viewer)
      ? 'Firmaste el acuerdo'
      : `Firma registrada: ${partyLabel(party, viewer)}`;
  },
  prepareDocuments: () => 'Documentos listos para firmar',
  voidDocuments: () => 'El documento anterior dejó de valer y sus firmas ya no cuentan',
  expireSigning: () => 'Cancelado sin completar la formalización',
  formalize: () => 'Acuerdo formalizado',
  confirmData: () => 'Datos confirmados',
  confirmDisbursement: () => 'Entrega del dinero confirmada',
  registerPayment: (_, number) => (number ? `Cuota ${number} registrada` : 'Cuota registrada'),
};

export const describeEvent = ({ type, subject }: AgreementEvent, viewer: Viewer): string =>
  Object.hasOwn(EVENT_LABELS, type)
    ? EVENT_LABELS[type as keyof typeof EVENT_LABELS](viewer, subject)
    : 'Actualización del acuerdo';

/** The history and the notices show the same: what was paid for concerns only who started it. */
export const visibleEvents = ({ events, isInitiator }: Pick<Agreement, 'events' | 'isInitiator'>) =>
  isInitiator
    ? events
    : events.filter(({ type }) => !['payFee', 'startPayment', 'failPayment'].includes(type));
