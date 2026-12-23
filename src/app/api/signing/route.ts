import { problem } from '@/server/problem';
import { readJsonBody } from '@/server/json-body';
import { handleSigning } from '@/server/signing/handler';
import { calculateQuote } from '@/shared/domain/loan';
import { signingRequestSchema } from '@/shared/domain/signing';

/** Several calls to DIGID in a row. */
export const maxDuration = 60;

export const POST = (request: Request): Promise<Response> =>
  handleSigning(request, async (service) => {
    const input = await readJsonBody(request, signingRequestSchema);
    // Calculated here: the amounts people sign never come from the browser.
    const quote = input ? calculateQuote(input.terms) : null;
    if (!input || !quote?.ok) return problem(422, 'invalid-signing-request');
    return Response.json(await service.prepare(input, quote.value, request.signal), { status: 201 });
  });
