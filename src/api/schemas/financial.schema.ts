import { z } from 'zod';
import { isoDateTime, successEnvelope } from './common.schema';

export const transactionSchema = z.object({
  id: z.number().int().positive(),
  type: z.enum(['income', 'expense']),
  amount: z.number().positive(),
  description: z.string(),
  category: z.string().optional(),
  referenceId: z.string().nullable().optional(),
  timestamp: isoDateTime,
  balanceBefore: z.number(),
  balanceAfter: z.number(),
});

export const accountSchema = z.object({
  id: z.number().int().positive(),
  // Swagger documents userId as a string; the API returns a number.
  userId: z.number().int().positive(),
  balance: z.number(),
  currency: z.literal('ROL'),
  createdAt: isoDateTime,
  updatedAt: isoDateTime,
  transactions: z.array(transactionSchema).optional(),
});

export const accountResponseSchema = successEnvelope(z.object({ account: accountSchema }));
export const transactionResponseSchema = successEnvelope(z.object({ transaction: transactionSchema }));
export const transactionListResponseSchema = successEnvelope(
  z.object({ transactions: z.array(transactionSchema), total: z.number().int().nonnegative() }),
);

export type Account = z.infer<typeof accountSchema>;
export type Transaction = z.infer<typeof transactionSchema>;
