import 'server-only';
import type { z } from 'zod';
import { readBody } from './request-body';

/** Null when the body is too large, is not JSON or does not have the expected shape. */
export async function readJsonBody<Schema extends z.ZodType>(
  request: Request,
  schema: Schema,
): Promise<z.output<Schema> | null> {
  const body = await readBody(request);
  try {
    return schema.safeParse(JSON.parse(body ?? '')).data ?? null;
  } catch {
    return null;
  }
}
