import { z } from 'zod';
import { isoDateTime, successEnvelope } from './common.schema';

export const userSchema = z.object({
  id: z.number().int().positive(),
  email: z.email(),
  displayedName: z.string(),
  isActive: z.boolean(),
  lastLogin: isoDateTime.nullable(),
  updatedAt: isoDateTime.optional(),
});

/** Returned by both `POST /register` (user is logged in right away) and `POST /login`. */
export const sessionSchema = z.object({
  user: userSchema,
  token: z.string().min(1),
  expiration: z.object({ hours: z.number().positive() }),
  loginTime: isoDateTime,
});

export const sessionResponseSchema = successEnvelope(sessionSchema);
export const profileResponseSchema = successEnvelope(userSchema);

export type User = z.infer<typeof userSchema>;
export type Session = z.infer<typeof sessionSchema>;
