import 'server-only';
import { z } from 'zod';

/** Addresses that receive tokens: plain http is for this computer only. */
export const secureUrlSchema = z
  .url()
  .refine((url) => new URL(url).protocol === 'https:' || new URL(url).hostname === 'localhost');
