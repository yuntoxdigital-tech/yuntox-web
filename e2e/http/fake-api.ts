import { createServer, type IncomingMessage, type Server } from 'node:http';
import { applyCommand, createDraft, type AgreementCommand } from '@/features/agreements/domain/lifecycle';
import type { Agreement, NewAgreement } from '@/features/agreements/domain/types';
import { calculateQuote, type LoanQuote, type LoanTerms } from '@/shared/domain/loan';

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
  /** Method, path and body of every call. */
  calls: { method: string; path: string; body: Record<string, unknown> }[] = [];
  isDown = false;
  /** Makes the API disagree with the total that the browser calculated. */
  extraCents = 0;
  /** A session that ended for good: the refresh token does not work either. */
  isSessionOver = false;
  private accessToken = 'access-1';
  private generation = 1;
  private readonly server: Server = createServer((request, response) => {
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

  countOf = (path: string): number => this.calls.filter((call) => call.path === path).length;

  private async answer(request: IncomingMessage): Promise<Reply> {
    const method = request.method ?? 'GET';
    const path = (request.url ?? '').replace('/api/v1', '');
    const body = await readJson(request);
    this.calls.push({ method, path, body });
    if (this.isDown) return { status: 503, body: { type: 'down' } };
    if (path.startsWith('/auth/')) return this.authenticate(path, body);
    if (request.headers.authorization !== `Bearer ${this.accessToken}`)
      return { status: 401, body: { type: 'expired' } };
    if (path === '/profile') return NOT_FOUND;
    return this.useAgreements(method, path, body);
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
