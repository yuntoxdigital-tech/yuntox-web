import { handleSigning } from '@/server/signing/handler';

type Context = RouteContext<'/api/signing/[reference]'>;

export const GET = (request: Request, { params }: Context): Promise<Response> =>
  handleSigning(request, async (service) =>
    Response.json(await service.read((await params).reference), { headers: { 'Cache-Control': 'no-store' } }),
  );

export const DELETE = (request: Request, { params }: Context): Promise<Response> =>
  handleSigning(request, async (service) => {
    await service.cancel((await params).reference);
    return new Response(null, { status: 204 });
  });
