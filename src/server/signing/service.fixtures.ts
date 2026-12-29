import { vi } from 'vitest';
import { calculateQuote, type LoanTerms } from '@/shared/domain/loan';
import type { SigningRequest } from '@/shared/domain/signing';
import { createSigningService } from './service';

const terms: LoanTerms = {
  name: 'Préstamo',
  principalCents: 1_000_000,
  interest: { method: 'fixed', amountCents: 150_000 },
  lateFee: { kind: 'daily', amountCents: 1_000 },
  frequency: 'monthly',
  customDays: 15,
  installmentCount: 12,
  startDate: '2026-12-23',
  firstPaymentDate: '2027-01-23',
};
export const request: SigningRequest = {
  folio: 'YTX-2026-00477',
  creatorRole: 'borrower',
  terms,
  signers: [
    { party: 'creator', name: 'Ana López', email: 'ana@example.com' },
    { party: 'counterparty', name: 'Luis Pérez', email: 'luis@example.com' },
  ],
  documents: ['loanContract', 'promissoryNote'],
};
const result = calculateQuote(terms);
if (!result.ok) throw new Error(result.error);
export const quote = result.value;

export const service = createSigningService({
  baseUrl: 'https://digid.example',
  clientId: 1,
  token: 'secret',
});
export const waiting = new AbortController().signal;

export interface FakeDocument {
  status: string;
  /** Signatory numbers that signed it. */
  signed: number[];
}
/** What the fake DIGID received and keeps, and how a test makes it fail. */
export const fake = {
  calls: [] as { path: string; body: unknown }[],
  /** Answers the given call of a service with an error. With `call` 0, every one. */
  failing: null as { path: string; call: number; status: number } | null,
  documents: new Map<number, FakeDocument>(),
  /** What a new document starts as. */
  initialStatus: 'En proceso de firma',
};

const signatory = (id: number, name: string, { signed }: FakeDocument) => ({
  id,
  name,
  status: signed.includes(id) ? 3 : 1,
  url_sign: `https://digid.example/firma/${id}`,
});

export function startFakeDigid(): void {
  Object.assign(fake, {
    calls: [],
    failing: null,
    documents: new Map(),
    initialStatus: 'En proceso de firma',
  });
  let nextSignatory = 10;
  vi.stubGlobal('fetch', async (url: URL, init: RequestInit) => {
    const body = init.body instanceof FormData ? init.body : JSON.parse(String(init.body ?? 'null'));
    const path = url.pathname;
    fake.calls.push({ path, body });
    const times = fake.calls.filter((call) => call.path === path).length;
    if (
      fake.failing &&
      path.endsWith(fake.failing.path) &&
      (fake.failing.call === 0 || fake.failing.call === times)
    )
      return Response.json({ message: 'Ana López' }, { status: fake.failing.status });
    if (path.endsWith('save_signatory')) return Response.json({ Data: { id: (nextSignatory += 1) } });
    if (path.endsWith('create_doc')) {
      const id = 99 + fake.documents.size;
      fake.documents.set(id, { status: fake.initialStatus, signed: [] });
      return Response.json({ IdDocumento: id });
    }
    if (path.endsWith('document/cancel')) {
      const document = fake.documents.get((body as { IdDocument: number }).IdDocument) as FakeDocument;
      if (document.status === 'Cancelado')
        return Response.json({ message: 'Documento no encontrado' }, { status: 404 });
      document.status = 'Cancelado';
    }
    if (!path.endsWith('info_document')) return Response.json({ success: true });
    const id = Number(url.searchParams.get('IdDocument'));
    const document = fake.documents.get(id) as FakeDocument;
    return Response.json({
      document: { id, status: document.status },
      // In another order, as nothing guarantees DIGID keeps ours.
      signatories: [
        signatory(12, 'Luis Pérez 0a1b2c3d - Sin RFC', document),
        signatory(11, 'Ana López 4e5f6a7b', document),
      ],
    });
  });
}

export const bodiesOf = (path: string) =>
  fake.calls.filter((call) => call.path.endsWith(path)).map(({ body }) => body);
export const cancelled = () =>
  bodiesOf('document/cancel').map((body) => (body as { IdDocument: number }).IdDocument);
export const change = (id: number, changes: Partial<FakeDocument>) =>
  Object.assign(fake.documents.get(id) as FakeDocument, changes);
export const prepare = async () => (await service.prepare(request, quote, waiting)).reference;
export const silence = () => vi.spyOn(console, 'error').mockImplementation(() => undefined);
export const orphan = (documentId: number, code = 'unavailable') => [
  `{"event":"digid-orphan-document","documentId":${documentId},"code":"${code}"}`,
];
