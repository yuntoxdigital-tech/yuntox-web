import { handleSigning } from '@/server/signing/handler';

export const GET = (
  request: Request,
  { params }: RouteContext<'/api/signing/[reference]/package'>,
): Promise<Response> =>
  handleSigning(
    request,
    async (service) =>
      new Response(await service.download((await params).reference), {
        headers: {
          'Content-Type': 'application/zip',
          'Content-Disposition': 'attachment; filename="YUNTOX-firmado.zip"',
          'Cache-Control': 'no-store',
        },
      }),
  );
