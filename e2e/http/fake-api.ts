import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { applyCommand, createDraft, type AgreementCommand } from '@/features/agreements/domain/lifecycle';
import type { Agreement, NewAgreement } from '@/features/agreements/domain/types';
import { LEGAL_DOCUMENTS, type ConsentRecord, type LegalDocumentId } from '@/shared/domain/consent';
import { EMPTY_PROFILE } from '@/features/profile/domain/profile';
import { calculateQuote, type LoanQuote, type LoanTerms } from '@/shared/domain/loan';

/** Who shares has given its name and email and said to be an adult; the profile is not complete. */
const SHARER_PROFILE = {
  ...EMPTY_PROFILE,
  firstNames: 'Ana',
  paternalSurname: 'Ejemplo',
  email: 'ana@example.com',
  isComplete: false,
};

interface Reply {
  status: number;
  body?: unknown;
}

const NOT_FOUND: Reply = { status: 404, body: { type: 'not-found' } };

function quoteOf(terms: LoanTerms): LoanQuote {
  const quote = calculateQuote(terms);
  if (!quote.ok) throw new Error(quote.error);
  return quote.value;
}

async function readJson(request: IncomingMessage): Promise<Record<string, unknown>> {
  let text = '';
  for await (const chunk of request) text += chunk;
  return text ? (JSON.parse(text) as Record<string, unknown>) : {};
}

/** Behaves as the assumed API contract, with one account and agreements in memory. */
export class FakeApi {
  agreements: Agreement[] = [];
  /** What the account that opens a link is shown, when it is not the one that shared it. */
  proposal: Agreement | undefined;
  notices: Record<string, unknown>[] = [];
  /** The signing progress that the provider reported to the API. */
  signing: unknown;
  /** The documents without signatures that it can deliver, by their identifier. */
  unsigned: Record<string, { url: string; readAt?: string }> = {};
  profile: unknown = SHARER_PROFILE;
  /** Method, path and body of every call. */
  calls: { method: string; path: string; body: Record<string, unknown> }[] = [];
  isDown = false;
  /** Makes the API disagree with the total that the browser calculated. */
  extraCents = 0;
  /** A session that ended for good: the refresh token does not work either. */
  isSessionOver = false;
  /** Already accepted, so the screens of the account open. */
  accepted: ConsentRecord[] = (Object.keys(LEGAL_DOCUMENTS) as LegalDocumentId[]).map((document) => ({
    document,
    version: LEGAL_DOCUMENTS[document].version,
    acceptedAt: new Date().toISOString(),
  }));
  /** What was sent to the temporary storage address, by file id. */
  readonly stored = new Map<string, { type: string; bytes: Buffer }>();
  /** How many times a file was read from the storage. */
  downloads = 0;
  private isPaid = false;
  private accessToken = 'access-1';
  private generation = 1;
  private readonly server: Server = createServer((request, response) => {
    if (request.url?.startsWith('/storage/')) return void this.storage(request, response);
    void this.answer(request).then(({ status, body }) => {
      response.writeHead(status, { 'Content-Type': 'application/json' });
      response.end(body === undefined ? undefined : JSON.stringify(body));
    });
  });

  listen = (port: number) => new Promise<void>((resolve) => this.server.listen(port, resolve));
  close = () => new Promise<void>((resolve) => this.server.close(() => resolve()));

  /** The access token of the browser stops working, as it does every few minutes. */
  expireAccess(): void {
    this.generation += 1;
    this.accessToken = `access-${this.generation}`;
  }

  /** Another origin, as a bucket is: it answers the preflight and takes no cookies. */
  private async storage(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const id = (request.url ?? '').slice('/storage/'.length);
    response.setHeader('Access-Control-Allow-Origin', '*');
    response.setHeader('Access-Control-Allow-Methods', 'PUT, GET');
    response.setHeader('Access-Control-Allow-Headers', 'content-type');
    if (request.method === 'PUT') {
      const chunks: Buffer[] = [];
      for await (const chunk of request) chunks.push(chunk as Buffer);
      this.stored.set(id, { type: request.headers['content-type'] ?? '', bytes: Buffer.concat(chunks) });
    }
    const file = this.stored.get(id);
    if (request.method !== 'GET' || !file) return void response.writeHead(204).end();
    this.downloads += 1;
    response.writeHead(200, { 'Content-Type': file.type }).end(file.bytes);
  }

  countOf = (path: string): number => this.calls.filter((call) => call.path === path).length;

  private async answer(request: IncomingMessage): Promise<Reply> {
    const method = request.method ?? 'GET';
    const path = (request.url ?? '').replace('/api/v1', '');
    const body = await readJson(request);
    this.calls.push({ method, path, body });
    if (this.isDown) return { status: 503, body: { type: 'down' } };
    if (path.startsWith('/auth/')) return this.authenticate(path, body);
    const { authorization } = request.headers;
    const isRejected = authorization !== `Bearer ${this.accessToken}`;
    const open = this.withoutSession(path, authorization, isRejected);
    if (open) return open;
    if (isRejected) return { status: 401, body: { type: 'expired' } };
    if (path === '/consents') return this.consents(method, body);
    if (path === '/consents/identity/revoke') return this.revokeIdentity();
    if (path === '/profile') return { status: 200, body: this.profile };
    if (path.includes('/signing')) return this.useSigning(path);
    return this.useInbox(path, body) ?? this.useAgreements(method, path, body);
  }

  private useSigning(path: string): Reply {
    const id = /\/documents\/(\w+)$/.exec(path)?.[1];
    if (!id) return { status: 200, body: this.signing };
    const document = this.unsigned[id];
    return document ? { status: 200, body: document } : { status: 404, body: {} };
  }

  /** What arrives for the account: the answer to a link and its notices. */
  private useInbox(path: string, body: Record<string, unknown>): Reply | undefined {
    if (path.endsWith('/link/channels')) return { status: 204 };
    if (path.endsWith('/link'))
      return { status: 200, body: { token: 'A'.repeat(22), expiresOn: '2099-01-01' } };
    if (path === '/links/respond') return this.respond(body);
    if (path === '/notices') return { status: 200, body: this.notices };
    if (path === '/notices/read') return { status: 204 };
    return undefined;
  }

  /** What answers without a session. */
  private withoutSession(
    path: string,
    authorization: string | undefined,
    isRejected: boolean,
  ): Reply | undefined {
    // The payment link needs no session: its token is the permission.
    if (path.startsWith('/payments/')) return this.pay(path);
    // A link also answers without a session, but not with a token that stopped working.
    if (path === '/links/resolve' && (!authorization || !isRejected))
      return this.resolveLink(Boolean(authorization));
    return undefined;
  }

  private pay(path: string): Reply {
    if (path === '/payments/checkout')
      return { status: 200, body: { checkoutUrl: 'https://checkout.stripe.com/c/pay/fake' } };
    const fee = { documentCents: 9_900, signatureCents: 7_255, vatCents: 2_745, totalCents: 19_900 };
    const view = { state: this.isPaid ? 'paid' : 'pending', folio: 'YTX-2099-00002', fee };
    return { status: 200, body: view };
  }

  /** What the provider would tell the API: only this makes a payment paid. */
  confirmPayment(): void {
    this.isPaid = true;
  }

  private useDocuments(method: string, path: string, body: Record<string, unknown>): Reply | undefined {
    const [, , , section, id] = path.split('/');
    const origin = 'http://localhost:4599/storage';
    if (section === 'payment') return { status: 200, body: { token: 'B'.repeat(22) } };
    if (section !== 'documents') return undefined;
    if (method === 'POST') {
      const fileId = `file-${this.stored.size + 1}`;
      const headers = { 'Content-Type': String(body.type) };
      return { status: 201, body: { id: fileId, uploadUrl: `${origin}/${fileId}`, headers } };
    }
    return { status: 200, body: { url: `${origin}/${id}` } };
  }

  private resolveLink(isSignedIn: boolean): Reply {
    if (!this.proposal) return { status: 200, body: { state: 'invalid' } };
    const view = { state: 'valid', kind: 'proposal' };
    return { status: 200, body: isSignedIn ? { ...view, proposal: this.proposal } : view };
  }

  private respond(body: Record<string, unknown>): Reply {
    const { proposal } = this;
    if (!proposal) return NOT_FOUND;
    const answer = { ...body };
    delete answer.token;
    this.agreements = [proposal];
    this.proposal = undefined;
    return this.execute(proposal, answer);
  }

  private revokeIdentity(): Reply {
    const revokedAt = new Date().toISOString();
    this.accepted = this.accepted.map((record) =>
      record.document === 'identity' ? { ...record, revokedAt } : record,
    );
    return { status: 200, body: this.accepted };
  }

  private consents(method: string, body: Record<string, unknown>): Reply {
    if (method === 'POST') {
      const { documents } = body as { documents: { document: LegalDocumentId; version: string }[] };
      const acceptedAt = new Date().toISOString();
      this.accepted.push(...documents.map((item) => ({ ...item, acceptedAt })));
    }
    return { status: 200, body: this.accepted };
  }

  private authenticate(path: string, { password }: Record<string, unknown>): Reply {
    if (path === '/auth/logout') return { status: 204 };
    if (path === '/auth/refresh' && this.isSessionOver) return { status: 401, body: { type: 'rejected' } };
    if (path === '/auth/login' && password !== 'Correcta1!')
      return { status: 401, body: { type: 'invalid-credentials' } };
    return {
      status: 200,
      body: { accessToken: this.accessToken, refreshToken: `refresh-${this.generation}` },
    };
  }

  private useAgreements(method: string, path: string, body: Record<string, unknown>): Reply {
    const documents = this.useDocuments(method, path, body);
    if (documents) return documents;
    const [, , folio, action] = path.split('/');
    if (!folio) return method === 'POST' ? this.create(body) : { status: 200, body: this.agreements };
    const agreement = this.agreements.find((candidate) => candidate.folio === folio);
    if (!agreement) return NOT_FOUND;
    return action === 'commands' ? this.execute(agreement, body) : { status: 200, body: agreement };
  }

  private create({ terms, expectedTotalCents, ...input }: Record<string, unknown>): Reply {
    const quote = quoteOf(terms as LoanTerms);
    if (expectedTotalCents !== quote.totalCents) return { status: 400, body: { type: 'wrong-total' } };
    const saved = { ...quote, totalCents: quote.totalCents + this.extraCents };
    const draft = { ...input, quote: saved } as NewAgreement;
    const agreement = createDraft(`YTX-${this.agreements.length + 1}`, draft, new Date().toISOString());
    this.agreements = [agreement, ...this.agreements];
    return { status: 201, body: agreement };
  }

  private execute(agreement: Agreement, body: Record<string, unknown>): Reply {
    const { version, updatedAt, ...command } = body;
    if (version !== agreement.version || updatedAt !== agreement.updatedAt)
      return { status: 409, body: { type: 'stale-version' } };
    if (command.type === 'changeTerms') {
      // The body carries the terms; the API calculates the amounts, as it does when creating.
      const { terms, ...rest } = command.terms as { terms: LoanTerms; expectedTotalCents: number };
      const { expectedTotalCents, ...named } = rest as { expectedTotalCents: number };
      const quote = quoteOf(terms);
      if (expectedTotalCents !== quote.totalCents) return { status: 400, body: { type: 'wrong-total' } };
      command.terms = { ...named, quote };
    }
    const result = applyCommand(
      agreement,
      command as unknown as AgreementCommand,
      new Date(Date.now()).toISOString(),
    );
    if (!result.ok) return { status: 409, body: { type: 'command-not-allowed' } };
    this.agreements = this.agreements.map((item) => (item.folio === agreement.folio ? result.value : item));
    return { status: 200, body: result.value };
  }
}
