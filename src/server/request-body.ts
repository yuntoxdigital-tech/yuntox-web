import 'server-only';

/** Room for a 999-payment schedule and its previous version. */
const MAX_BODY_BYTES = 512 * 1024;

/** Reads the body while counting, so an oversized one is dropped before it fills the memory. */
export async function readBody(request: Request): Promise<string | null> {
  if (!request.body) return '';
  const decoder = new TextDecoder();
  const reader = request.body.getReader();
  let text = '';
  let size = 0;
  for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
    size += chunk.value.byteLength;
    if (size > MAX_BODY_BYTES) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(chunk.value, { stream: true });
  }
  return text + decoder.decode();
}
