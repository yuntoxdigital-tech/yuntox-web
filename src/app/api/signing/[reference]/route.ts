import { z } from 'zod';
import { handleSigning } from '@/server/signing/handler';
import { SIGNING_PARTIES } from '@/shared/domain/signing';

type Context = RouteContext<'/api/signing/[reference]'>;

/** The demo has no accounts in the server: the API checks who asks. */
export const GET = (request: Request, { params }: Context): Promise<Response> =>
  handleSigning(request, async (service) => {
    const party = z.enum(SIGNING_PARTIES).safeParse(new URL(request.url).searchParams.get('party')).data;
    const session = await service.read((await params).reference, party);
    return Response.json(session, { headers: { 'Cache-Control': 'no-store' } });
  });

export const DELETE = (request: Request, { params }: Context): Promise<Response> =>
  handleSigning(request, async (service) => {
    const { reference } = await params;
    // An agreement that ended closes its documents even if somebody signed.
    const hasEnded = new URL(request.url).searchParams.get('agreement') === 'ended';
    await (hasEnded ? service.close(reference) : service.cancel(reference));
    return new Response(null, { status: 204 });
  });
