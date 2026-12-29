import type { z } from 'zod';

/** An API may answer null for what an agreement does not have. */
export const orAbsent = <Schema extends z.ZodType>(schema: Schema) =>
  schema
    .nullable()
    .transform((value) => value ?? undefined)
    .optional();
