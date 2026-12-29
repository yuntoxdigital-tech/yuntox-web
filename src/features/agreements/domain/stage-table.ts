import { capitalize } from '@/shared/lib/capitalize';
import { nounOf, type Noun } from './noun';
import * as rules from './rules';
import { GUARANTOR_ROWS } from './stage-guarantor-rows';
import type { Agreement } from './types';

/** The stages people see. A rejection and an expiry are cancellations with their reason. */
export const STAGE_LABELS = {
  created: 'Creado',
  accepted: 'Aceptado',
  formalized: 'Formalizado',
  active: 'Activo',
  late: 'Con atraso',
  settled: 'Liquidado',
  cancelled: 'Cancelado',
} as const;
export type Stage = keyof typeof STAGE_LABELS;

export type Situation =
  | 'draft'
  | 'sent'
  | 'adjustments'
  | 'documents'
  | 'payment'
  | 'confirming'
  | 'guarantor'
  | 'guarantorMissing'
  | 'guarantorData'
  | 'preparing'
  | 'yourSignature'
  | 'theirSignature'
  | 'guarantorSignature'
  | 'formalize'
  | 'formalized'
  | 'active'
  | 'late'
  | 'settled'
  | 'declined'
  | 'cancelled'
  | 'expired'
  | 'unpaid';

export type StageAction =
  | 'review'
  | 'respond'
  | 'share'
  | 'modify'
  | 'formalize'
  | 'confirmDisbursement'
  | 'registerPayment'
  | 'newProposal'
  | null;

type Viewer = Pick<Agreement, 'role' | 'isInitiator' | 'counterpartyName'>;

export interface StageDetails {
  /** When it was closed. */
  date?: string;
  /** The next installment, such as "la cuota 3 de 12". */
  installment?: string;
  /** Late because somebody marked it, with no date passed yet. */
  isMarkedOnly?: boolean;
  /** The guarantor was invited and its link ran out. */
  isExpiredInvitation?: boolean;
  /** Who still has to sign, such as "Falta: tú". */
  missing?: string;
}

export interface StageView {
  stage: Stage;
  label: string;
  /** What is missing and whose turn it is. */
  line: string;
  guidance: string;
  /** The main thing this person can do now. */
  action: StageAction;
}

export interface Reader {
  /** Started the agreement, was invited to it, or backs it. */
  side: 'initiator' | 'other' | 'guarantor';
  isBorrower: boolean;
  noun: Noun;
  /** The other side, as this person knows it: only who started it wrote a name. */
  them: string;
  date: string;
  installment: string;
  isMarkedOnly: boolean;
  isExpiredInvitation: boolean;
  missing: string;
}

const signing = ({ missing }: Reader): string =>
  missing ? `Firmas pendientes · ${missing}` : 'Firmas pendientes';

/** Line, guidance and action. */
export type Cell = [string, string, StageAction?];

const PARTY = 'quien inició el acuerdo';

/** Who started it and who was invited can both take part; the guarantor only reads. */
export const forParties = ({ side }: Reader, action: StageAction): StageAction =>
  side === 'guarantor' ? null : action;

const CORRECTION_PENDING = `Falta que ${PARTY} lo corrija y lo reenvíe.`;

/** One row per situation: what each person reads and can do. */
const TABLE: Record<Situation, { stage: Stage; read: (reader: Reader) => Cell }> = {
  draft: {
    stage: 'created',
    read: ({ side, noun }) =>
      side === 'initiator'
        ? [
            `Falta que compartas la ${noun}`,
            'Revisa las condiciones y los respaldos, y compártelas.',
            'review',
          ]
        : [`Falta que ${PARTY} lo comparta`, 'Todavía se está preparando.'],
  },
  sent: {
    stage: 'created',
    read: ({ side, them, noun }) => {
      if (side === 'initiator')
        return [
          `Enviado, espera aceptación de ${them}`,
          `Si no responde en ${rules.RESPONSE_DAYS} días, la ${noun} se cancela.`,
          'share',
        ];
      return side === 'other'
        ? [`Te toca responder la ${noun}`, 'Revisa las condiciones antes de decidir.', 'respond']
        : ['Esperando aceptación', `La ${noun} está pendiente de respuesta.`];
    },
  },
  adjustments: {
    stage: 'created',
    read: ({ side }) =>
      side === 'initiator'
        ? [
            'Ajustes solicitados: te toca modificar las condiciones',
            'Acuerda los cambios y reenvíalas. La versión anterior se conserva.',
            'modify',
          ]
        : [`Ajustes solicitados: falta que ${PARTY} lo corrija`, CORRECTION_PENDING],
  },
  documents: {
    stage: 'accepted',
    read: (reader) => {
      const { side, isBorrower, them } = reader;
      const owner = side === 'guarantor' ? 'el prestatario' : them;
      return [
        side !== 'guarantor' && isBorrower
          ? 'Te toca entregar tus documentos'
          : `Falta que ${owner} entregue sus documentos`,
        'Después sigue la formalización.',
        forParties(reader, 'formalize'),
      ];
    },
  },
  payment: {
    stage: 'accepted',
    read: (reader) => {
      if (reader.side === 'initiator')
        return [
          'Pendiente de pago: te toca completarlo',
          'Es el pago del servicio, antes de las firmas.',
          'formalize',
        ];
      return [
        reader.side === 'other'
          ? `Falta que ${PARTY} complete la formalización`
          : 'Falta completar la formalización',
        'Después siguen las firmas.',
        forParties(reader, 'formalize'),
      ];
    },
  },
  // Only who pays reads it: there is nothing to do but wait.
  confirming: {
    stage: 'accepted',
    read: () => ['Estamos confirmando tu pago', 'Puede tardar. No pagues de nuevo.'],
  },
  ...GUARANTOR_ROWS,
  preparing: {
    stage: 'accepted',
    read: (reader) => [
      'Falta preparar los documentos para firmar',
      'La firma se activa cuando estén listos.',
      forParties(reader, 'formalize'),
    ],
  },
  yourSignature: {
    stage: 'accepted',
    // The guarantor signs too.
    read: (reader) => [signing(reader), 'Revisa los documentos antes.', 'formalize'],
  },
  guarantorSignature: {
    stage: 'accepted',
    read: (reader) => ['Esperando firma del aval', 'Es la última firma.', forParties(reader, 'formalize')],
  },
  theirSignature: {
    stage: 'accepted',
    read: (reader) => [
      signing(reader),
      'El acuerdo se formaliza cuando firman todas las personas.',
      forParties(reader, 'formalize'),
    ],
  },
  formalize: {
    stage: 'accepted',
    read: (reader) => [
      'Todo listo: falta completar la formalización',
      'Los requisitos están completos.',
      forParties(reader, 'formalize'),
    ],
  },
  formalized: { stage: 'formalized', read: awaitingReceipt },
  // The same question on a trust request, which is already active.
  active: { stage: 'active', read: (reader) => paying(reader, '') },
  late: {
    stage: 'late',
    read: (reader) => paying(reader, reader.isMarkedOnly ? 'Marcado con atraso: ' : 'Hay un pago vencido: '),
  },
  settled: {
    stage: 'settled',
    read: () => ['Todos los pagos registrados', 'El préstamo quedó pagado. Puedes descargar la constancia.'],
  },
  declined: {
    stage: 'cancelled',
    read: ({ side, them, date, noun }) => {
      const guidance = 'No se generaron registros negativos para ninguna de las partes.';
      if (side === 'initiator') return [`${them} no aceptó el ${date}`, guidance, 'newProposal'];
      return side === 'other'
        ? [`No aceptaste la ${noun} el ${date}`, guidance]
        : [`La ${noun} no fue aceptada el ${date}`, guidance];
    },
  },
  cancelled: {
    stage: 'cancelled',
    read: ({ side, date }) =>
      side === 'initiator'
        ? [`Cancelaste el acuerdo el ${date}`, 'El registro se conserva para consulta.', 'newProposal']
        : [`Cancelado por ${PARTY} el ${date}`, 'El registro se conserva para consulta.'],
  },
  expired: {
    stage: 'cancelled',
    read: ({ side, date }) => [
      `Venció sin respuesta el ${date}`,
      `Pasaron ${rules.RESPONSE_DAYS} días sin respuesta.`,
      side === 'initiator' ? 'newProposal' : null,
    ],
  },
  unpaid: {
    stage: 'cancelled',
    read: ({ side, date }) => [
      `Cancelado sin completar la formalización el ${date}`,
      'No se generaron registros negativos para ninguna de las partes.',
      side === 'initiator' ? 'newProposal' : null,
    ],
  },
};

function awaitingReceipt({ side, isBorrower, them }: Reader): Cell {
  const guidance = 'El calendario de pagos se activa al confirmar la entrega del dinero.';
  if (side !== 'guarantor' && isBorrower)
    return ['Te toca confirmar que recibiste el dinero', guidance, 'confirmDisbursement'];
  const borrower = side === 'guarantor' ? 'el prestatario' : them;
  return [`Falta que ${borrower} confirme que recibió el dinero`, guidance];
}

function paying({ side, isBorrower, them, installment }: Reader, prefix: string): Cell {
  const guidance = 'Cada cuota se registra en Seguimiento de pagos. No se agregan penalizaciones.';
  const borrower = side === 'guarantor' ? 'el prestatario' : them;
  const turn =
    side !== 'guarantor' && isBorrower
      ? `te toca pagar ${installment}`
      : `${borrower} debe pagar ${installment}`;
  const line = prefix ? prefix + turn : capitalize(turn);
  return [line, guidance, side === 'guarantor' ? null : 'registerPayment'];
}

export function stageView(
  situation: Situation,
  { role, isInitiator, counterpartyName }: Viewer,
  {
    date = '',
    installment = 'la siguiente cuota',
    isMarkedOnly = false,
    isExpiredInvitation = false,
    missing = '',
  }: StageDetails = {},
): StageView {
  const invited = isInitiator ? 'initiator' : 'other';
  const side = role === 'guarantor' ? 'guarantor' : invited;
  const { stage, read } = TABLE[situation];
  const [line, guidance, action = null] = read({
    side,
    isBorrower: role === 'borrower',
    noun: nounOf({ role, isInitiator }),
    them: side === 'initiator' ? counterpartyName : PARTY,
    date,
    installment,
    isMarkedOnly,
    isExpiredInvitation,
    missing,
  });
  return { stage, label: STAGE_LABELS[stage], line, guidance, action };
}
