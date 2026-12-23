import 'server-only';
import { z } from 'zod';
import { secureUrlSchema } from '../secure-url';

const configSchema = z.object({
  baseUrl: secureUrlSchema,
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
