/**
 * Downloads the whole body. Called next to `fetch`, so a connection that stops halfway fails there, as a known error,
 * instead of later wherever the body is read.
 */
export async function bufferResponse(response: Response): Promise<Response> {
  const body = await response.arrayBuffer();
  const { status, statusText, headers } = response;
  return new Response(body.byteLength > 0 ? body : null, { status, statusText, headers });
}
