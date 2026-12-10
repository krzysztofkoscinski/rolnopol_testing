import { z } from 'zod';

export const isoDateTime = z.iso.datetime();

/**
 * Every successful Rolnopol response is wrapped as `{ success: true, data, ... }`.
 * The transform unwraps it, so clients return just the payload.
 */
export const successEnvelope = <T extends z.ZodType>(data: T) =>
  z
    .object({
      success: z.literal(true),
      timestamp: isoDateTime.optional(),
      data,
    })
    // zod cannot infer the shape of an object built from a generic schema, hence the cast
    .transform((body) => (body as { data: z.output<T> }).data);

/** Shape shared by every failed response. */
export const errorResponseSchema = z.object({
  success: z.literal(false),
  timestamp: isoDateTime.optional(),
  error: z.string().min(1),
});

/** Successful response without a meaningful payload (e.g. logout). */
export const acknowledgementSchema = z.object({ success: z.literal(true) });
