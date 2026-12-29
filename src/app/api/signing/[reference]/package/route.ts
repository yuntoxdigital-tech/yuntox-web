import { handleSigning } from '@/server/signing/handler';
import { problem } from '@/server/problem';
import { DOCUMENT_NAMES, documentSchema } from '@/shared/domain/signing';

export const GET = (
  request: Request,
  { params }: RouteContext<'/api/signing/[reference]/package'>,
): Promise<Response> =>
  handleSigning(request, async (service) => {
    const type = documentSchema.safeParse(new URL(request.url).searchParams.get('document')).data;
    if (!type) return problem(422, 'invalid-document');
    const file = await service.download((await params).reference, type);
    const name = DOCUMENT_NAMES[type].shortName.replace('é', 'e');
    return new Response(file, {
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="YUNTOX-${name}-firmado.zip"`,
        'Cache-Control': 'no-store',
      },
    });
  });
