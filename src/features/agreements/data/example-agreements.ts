import { calculateQuote, type LoanQuote } from '@/shared/domain/loan';
import { addMonths, businessDate } from '@/shared/lib/dates';
import { applyCommand, createDraft, type AgreementCommand } from '../domain/lifecycle';
import type { SafeguardId } from '../domain/safeguards';
import type { Agreement, AgreementRole } from '../domain/types';

interface Example {
  name: string;
  counterpartyName: string;
  principalCents: number;
  monthsAgo: number;
  history: AgreementCommand[];
  /** As an agreement saved while lateness could be marked by hand. */
  isMarkedLate?: true;
  role?: AgreementRole;
}

const SAFEGUARDS: SafeguardId[] = ['officialId', 'proofOfAddress', 'loanContract', 'promissoryNote'];
const INSTALLMENTS = 12;

const ACCEPTED: AgreementCommand[] = [{ type: 'send' }, { type: 'accept' }];
const FORMALIZED: AgreementCommand[] = [
  ...ACCEPTED,
  { type: 'submitEvidence', safeguard: 'proofOfAddress' },
  { type: 'payFee', method: 'spei' },
  { type: 'sign', party: 'creator' },
  { type: 'sign', party: 'counterparty' },
  { type: 'formalize' },
];
const activeWith = (payments: number): AgreementCommand[] => [
  ...FORMALIZED,
  { type: 'confirmDisbursement' },
  ...Array.from({ length: payments }, (_, index) => ({
    type: 'registerPayment' as const,
    installmentNumber: index + 1,
  })),
];

const EXAMPLES: Example[] = [
  {
    name: 'Préstamo para computadora',
    counterpartyName: 'Andrea López',
    principalCents: 1_500_000,
    monthsAgo: 4,
    history: activeWith(3),
  },
  {
    name: 'Reparación de vehículo',
    counterpartyName: 'Carlos Mendoza',
    principalCents: 1_000_000,
    monthsAgo: 4,
    history: activeWith(2),
    isMarkedLate: true,
  },
  {
    name: 'Gastos médicos imprevistos',
    counterpartyName: 'Mariana Morales',
    principalCents: 800_000,
    monthsAgo: 0,
    history: FORMALIZED,
  },
  {
    name: 'Herramientas de carpintería',
    counterpartyName: 'Roberto Gómez',
    principalCents: 1_250_000,
    // Recent, so the days to pay for the service are still running.
    monthsAgo: 0,
    history: ACCEPTED,
  },
  {
    name: 'Curso de especialización',
    counterpartyName: 'Sofía Valenzuela',
    principalCents: 600_000,
    monthsAgo: 0,
    history: [{ type: 'send' }],
  },
  {
    name: 'Depósito de renta',
    counterpartyName: 'Fernando Ruiz',
    principalCents: 1_400_000,
    monthsAgo: 13,
    history: activeWith(INSTALLMENTS),
  },
  {
    name: 'Traspaso de local comercial',
    counterpartyName: 'Gabriel Castro',
    principalCents: 2_500_000,
    monthsAgo: 2,
    history: [{ type: 'send' }, { type: 'decline' }],
  },
  {
    name: 'Préstamo para remodelación',
    counterpartyName: 'Daniela García',
    principalCents: 1_000_000,
    monthsAgo: 0,
    history: [{ type: 'send' }, { type: 'requestAdjustments' }],
    role: 'borrower',
  },
  {
    name: 'Compra de herramientas',
    counterpartyName: 'Roberto Gómez',
    principalCents: 900_000,
    monthsAgo: 3,
    history: activeWith(1),
    role: 'guarantor',
  },
];

function buildQuote({ name, principalCents }: Example, startDate: string): LoanQuote {
  const result = calculateQuote({
    name,
    principalCents,
    interest: { method: 'fixed', amountCents: (principalCents * 12) / 100 },
    lateFee: { kind: 'daily', amountCents: 0 },
    frequency: 'monthly',
    customDays: 15,
    installmentCount: INSTALLMENTS,
    startDate,
    firstPaymentDate: addMonths(startDate, 1),
  });
  if (!result.ok) throw new Error(`Invalid example: ${result.error}`);
  return result.value;
}

/** For the tests only. Fictional agreements replayed through the real lifecycle, so they can never reach an impossible state. */
export function buildExampleAgreements(now: Date): Agreement[] {
  return EXAMPLES.map((example, index) => {
    const startDate = addMonths(businessDate(now), -example.monthsAgo);
    const createdAt = `${startDate}T18:00:00.000Z`;
    const { counterpartyName, history, role = 'lender' } = example;
    const draft = createDraft(
      `YTX-DEMO-${String(index + 1).padStart(5, '0')}`,
      { role: 'lender', counterpartyName, quote: buildQuote(example, startDate), safeguards: SAFEGUARDS },
      createdAt,
    );
    const agreement = history.reduce((current, command) => {
      const result = applyCommand(current, command, createdAt);
      if (!result.ok) throw new Error(`Invalid example step: ${command.type}`);
      return result.value;
    }, draft);
    const status = example.isMarkedLate ? 'late' : agreement.status;
    return { ...agreement, status, role, isExample: true, isInitiator: role !== 'guarantor' };
  });
}
