import { createServer, type Server } from 'node:http';

export const DIGID_PORT = 4598;
const SIGNED = 3;
const WAITING = 1;

/** What the test decides DIGID answers. */
export const digid = {
  names: [] as string[],
  signedCount: 0,
  isDown: false,
  isCancelled: false,
  invitations: [] as unknown[],
  reset() {
    Object.assign(this, { names: [], signedCount: 0, isDown: false, isCancelled: false, invitations: [] });
  },
};

function documentStatus(): string {
  if (digid.isCancelled) return 'Cancelado';
  return digid.signedCount >= digid.names.length ? 'Completado' : 'En proceso de firma';
}

function answer(path: string, body: string): unknown {
  if (path.endsWith('save_signatory'))
    return { Data: { id: digid.names.push((JSON.parse(body) as { Name: string }).Name) } };
  if (path.endsWith('create_doc')) return { IdDocumento: 7 };
  if (path.endsWith('request_sign')) digid.invitations.push(JSON.parse(body));
  if (!path.endsWith('info_document')) return { success: true };
  return {
    document: { id: 7, status: documentStatus() },
    signatories: digid.names.map((name, index) => ({
      id: index + 1,
      name,
      url_sign: `http://localhost:${DIGID_PORT}/firma/${index + 1}`,
      status: index < digid.signedCount ? SIGNED : WAITING,
    })),
  };
}

export async function startDigid(): Promise<Server> {
  const server = createServer(async (request, response) => {
    let body = '';
    for await (const chunk of request) body += chunk;
    const path = (request.url ?? '').split('?')[0] ?? '';
    if (path.includes('/signature/download/')) {
      response.writeHead(200, { 'Content-Type': 'application/zip' }).end('PK');
      return;
    }
    response.writeHead(digid.isDown ? 500 : 200, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify(digid.isDown ? {} : answer(path, body)));
  });
  await new Promise<void>((resolve) => server.listen(DIGID_PORT, resolve));
  return server;
}
