import { readJsonBody } from '@/server/json-body';
import { problem } from '@/server/problem';
import { handleSigning } from '@/server/signing/handler';
import { invitationSchema } from '@/shared/domain/signing';

export const POST = (
  request: Request,
  { params }: RouteContext<'/api/signing/[reference]/invitations'>,
): Promise<Response> =>
  handleSigning(request, async (service) => {
    const input = await readJsonBody(request, invitationSchema);
    if (!input) return problem(422, 'invalid-invitation');
    await service.invite((await params).reference, input.party);
    return new Response(null, { status: 204 });
  });
