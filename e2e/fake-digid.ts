import { createServer, type Server } from 'node:http';

export const DIGID_PORT = 4598;
const SIGNED = 3;
const WAITING = 1;

interface FakeDocument {
  id: number;
  name: string;
  isCancelled: boolean;
}

const initial = () => ({
  names: [] as string[],
  documents: [] as FakeDocument[],
  /** How many people signed, of every document. */
  signedCount: 0,
  /** The same for one document, by its number. */
  signedOf: {} as Record<number, number>,
  /** The date DIGID gives each signature, by signatory number: Mexico City time without zone. */
  dates: {} as Record<string, string>,
  isDown: false,
  /** Only cancelling fails: everything else answers. */
  isCancelDown: false,
  isCancelled: false,
  /** The creation that fails, counting from 1. */
  failingCreation: 0,
  invitations: [] as unknown[],
  /** The services asked for, in order. */
  calls: [] as string[],
  /** How long creating a document takes. */
  delayMs: 0,
  cancellations: [] as number[],
});

/** What the test decides DIGID answers. */
export const digid = {
  ...initial(),
  reset() {
    Object.assign(this, initial());
  },
};

const signedBy = ({ id }: FakeDocument): number => digid.signedOf[id] ?? digid.signedCount;

const isCancelled = (document: FakeDocument): boolean => digid.isCancelled || document.isCancelled;

function documentStatus(document: FakeDocument): string {
  if (isCancelled(document)) return 'Cancelado';
  return signedBy(document) >= digid.names.length ? 'Completado' : 'En proceso de firma';
}

function info(document: FakeDocument) {
  return {
    document: { id: document.id, status: documentStatus(document) },
    signatories: digid.names.map((name, index) => ({
      id: index + 1,
      name,
      url_sign: `http://localhost:${DIGID_PORT}/firma/${document.id}/${index + 1}`,
      status: index < signedBy(document) ? SIGNED : WAITING,
      signature: index < signedBy(document) ? { fecha: digid.dates[`${document.id}-${index + 1}`] } : null,
    })),
  };
}

const NOT_FOUND = { status: 404, body: { message: 'Documento no encontrado' } };

function cancel(body: string): { status?: number; body: unknown } {
  if (digid.isCancelDown) return { status: 500, body: {} };
  const { IdDocument } = JSON.parse(body) as { IdDocument: number };
  const document = digid.documents.find(({ id }) => id === IdDocument);
  if (!document || isCancelled(document)) return NOT_FOUND;
  document.isCancelled = true;
  digid.cancellations.push(document.id);
  return { body: { success: true } };
}

function answer(url: URL, body: string): { status?: number; body: unknown } {
  const path = url.pathname;
  const find = (id: number) => digid.documents.find((document) => document.id === id);
  if (path.endsWith('save_signatory'))
    return { body: { Data: { id: digid.names.push((JSON.parse(body) as { Name: string }).Name) } } };
  if (path.endsWith('create_doc')) {
    const id = digid.documents.length + 7;
    digid.documents.push({ id, name: /YUNTOX-PRUEBA-[^\r\n]+/.exec(body)?.[0] ?? '', isCancelled: false });
    if (digid.documents.length === digid.failingCreation) return { status: 500, body: {} };
    return { body: { IdDocumento: id } };
  }
  if (path.endsWith('document/cancel')) return cancel(body);
  if (path.endsWith('request_sign')) digid.invitations.push(JSON.parse(body));
  if (!path.endsWith('info_document')) return { body: { success: true } };
  const document = find(Number(url.searchParams.get('IdDocument')));
  return document ? { body: info(document) } : NOT_FOUND;
}

export async function startDigid(): Promise<Server> {
  const server = createServer(async (request, response) => {
    let body = '';
    for await (const chunk of request) body += chunk;
    const url = new URL(request.url ?? '/', `http://localhost:${DIGID_PORT}`);
    if (url.pathname.includes('/signature/download/')) {
      response.writeHead(200, { 'Content-Type': 'application/zip' }).end('PK');
      return;
    }
    digid.calls.push(url.pathname);
    if (url.pathname.endsWith('create_doc') && digid.delayMs)
      await new Promise((done) => setTimeout(done, digid.delayMs));
    const result = digid.isDown ? { status: 500, body: {} } : answer(url, body);
    response.writeHead(result.status ?? 200, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify(result.body));
  });
  await new Promise<void>((resolve) => server.listen(DIGID_PORT, resolve));
  return server;
}
