import { fail, ok, type Result } from '@/shared/lib/result';
import * as rules from './rules';
import type { SafeguardId } from './safeguards';
import type {
  Agreement,
  AgreementProgress,
  AgreementTerms,
  NewAgreement,
  PaymentMethod,
  SigningParty,
} from './types';

export type AgreementCommand =
  | { type: 'chooseSafeguards'; safeguards: SafeguardId[] }
  | { type: 'changeTerms'; terms: AgreementTerms }
  | { type: 'send' }
  | { type: 'accept' }
  | { type: 'requestAdjustments' }
  | { type: 'decline' }
  | { type: 'cancel' }
  | { type: 'submitEvidence'; safeguard: SafeguardId }
  | { type: 'verifyEvidence'; safeguard: SafeguardId }
  | { type: 'inviteGuarantor' }
  | { type: 'confirmGuarantor' }
  | { type: 'payFee'; method: PaymentMethod }
  | { type: 'sign'; party: SigningParty }
  | { type: 'formalize' }
  | { type: 'confirmDisbursement' }
  | { type: 'markLate' }
  /** The number protects against registering the same installment twice. */
  | { type: 'registerPayment'; installmentNumber: number };

export type CommandType = AgreementCommand['type'];
type Changes = Partial<Agreement>;
type Handler<Type extends CommandType> = (
  agreement: Agreement,
  command: Extract<AgreementCommand, { type: Type }>,
  now: string,
) => Changes | null;

const EMPTY_PROGRESS: AgreementProgress = {
  submittedEvidence: [],
  verifiedEvidence: [],
  guarantor: 'pending',
  feePaidWith: null,
  signatures: [],
  paidInstallments: 0,
};

const when = (allowed: boolean, changes: () => Changes): Changes | null => (allowed ? changes() : null);

const withProgress = ({ progress }: Agreement, changes: Partial<AgreementProgress>): Changes => ({
  progress: { ...progress, ...changes },
});

/** Returns the resulting changes, or null when the transition is not allowed in the current state. */
const HANDLERS: { [Type in CommandType]: Handler<Type> } = {
  chooseSafeguards: (agreement, { safeguards }) =>
    when(rules.canEditSafeguards(agreement), () => ({ safeguards })),
  changeTerms: (agreement, { terms }, now) =>
    when(rules.canEditTerms(agreement), () => {
      if (agreement.status === 'draft') return terms;
      const { version, counterpartyName, quote, revisions } = agreement;
      return {
        ...terms,
        status: 'sent',
        version: version + 1,
        revisions: [...revisions, { version, counterpartyName, quote, replacedAt: now }],
      };
    }),
  send: (agreement) => when(agreement.status === 'draft', () => ({ status: 'sent' })),
  accept: (agreement) => when(agreement.status === 'sent', () => ({ status: 'accepted' })),
  requestAdjustments: (agreement) =>
    when(agreement.status === 'sent', () => ({ status: 'adjustmentsRequested' })),
  decline: (agreement) => when(agreement.status === 'sent', () => ({ status: 'declined' })),
  cancel: (agreement) => when(rules.canCancel(agreement), () => ({ status: 'cancelled' })),
  submitEvidence: (agreement, { safeguard }) => {
    const { submittedEvidence } = agreement.progress;
    const isPending =
      rules.requiredEvidence(agreement).includes(safeguard) && !submittedEvidence.includes(safeguard);
    return when(agreement.status === 'accepted' && isPending, () =>
      withProgress(agreement, { submittedEvidence: [...submittedEvidence, safeguard] }),
    );
  },
  verifyEvidence: (agreement, { safeguard }) => {
    const { submittedEvidence, verifiedEvidence } = agreement.progress;
    const isPending = submittedEvidence.includes(safeguard) && !verifiedEvidence.includes(safeguard);
    return when(agreement.status === 'accepted' && isPending, () =>
      withProgress(agreement, { verifiedEvidence: [...verifiedEvidence, safeguard] }),
    );
  },
  inviteGuarantor: (agreement) =>
    when(
      agreement.status === 'accepted' &&
        rules.needsGuarantor(agreement) &&
        agreement.progress.guarantor === 'pending',
      () => withProgress(agreement, { guarantor: 'invited' }),
    ),
  confirmGuarantor: (agreement) =>
    when(agreement.status === 'accepted' && agreement.progress.guarantor === 'invited', () =>
      withProgress(agreement, { guarantor: 'confirmed' }),
    ),
  payFee: (agreement, { method }) =>
    when(rules.canPayFee(agreement), () => withProgress(agreement, { feePaidWith: method })),
  sign: (agreement, { party }) =>
    when(rules.canSign(agreement, party), () =>
      withProgress(agreement, { signatures: [...agreement.progress.signatures, party] }),
    ),
  formalize: (agreement) => when(rules.canFormalize(agreement), () => ({ status: 'formalized' })),
  confirmDisbursement: (agreement) => when(agreement.status === 'formalized', () => ({ status: 'active' })),
  markLate: (agreement) => when(agreement.status === 'active', () => ({ status: 'late' })),
  registerPayment: (agreement, { installmentNumber }) =>
    when(
      rules.isRunning(agreement) && rules.nextInstallment(agreement)?.number === installmentNumber,
      () => ({
        ...withProgress(agreement, { paidInstallments: installmentNumber }),
        status: installmentNumber === agreement.quote.installments.length ? 'settled' : 'active',
      }),
    ),
};

function subjectOf(command: AgreementCommand): string | undefined {
  if ('safeguard' in command) return command.safeguard;
  if ('party' in command) return command.party;
  if ('method' in command) return command.method;
  if ('installmentNumber' in command) return String(command.installmentNumber);
  return undefined;
}

/** Single entry point for every change. Demo only: in production the backend owns these transitions. */
export function applyCommand(
  agreement: Agreement,
  command: AgreementCommand,
  now: string,
): Result<Agreement, 'commandNotAllowed'> {
  // TypeScript cannot correlate the handler with its own command across a union.
  const handler = HANDLERS[command.type] as Handler<CommandType>;
  const changes = rules.canOperate(agreement) ? handler(agreement, command, now) : null;
  if (!changes) return fail('commandNotAllowed');

  const subject = subjectOf(command);
  const event = { type: command.type, at: now, ...(subject ? { subject } : {}) };
  return ok({ ...agreement, ...changes, updatedAt: now, events: [...agreement.events, event] });
}

export function createDraft(folio: string, input: NewAgreement, now: string): Agreement {
  return {
    folio,
    ...input,
    status: 'draft',
    version: 1,
    createdAt: now,
    updatedAt: now,
    progress: EMPTY_PROGRESS,
    revisions: [],
    events: [],
    isExample: false,
  };
}
