import 'server-only';
import { z } from 'zod';

/** The token travels in this connection, so plain http is for this computer only. */
const baseUrlSchema = z
  .url()
  .refine((url) => new URL(url).protocol === 'https:' || new URL(url).hostname === 'localhost');

const configSchema = z.object({
  baseUrl: baseUrlSchema,
  clientId: z.coerce.number().int().positive(),
  token: z.string().min(1),
});
export type DigidConfig = z.infer<typeof configSchema>;

/** The token gives access to every document of the account, so it must never leave the server. */
export const readDigidConfig = (): DigidConfig =>
  configSchema.parse({
    baseUrl: process.env.DIGID_BASE_URL,
    clientId: process.env.DIGID_CLIENT_ID,
    token: process.env.DIGID_TOKEN,
  });
