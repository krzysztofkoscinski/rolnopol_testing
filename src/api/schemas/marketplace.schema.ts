import { z } from 'zod';
import { isoDateTime, successEnvelope } from './common.schema';

export const itemTypeSchema = z.enum(['field', 'animal']);

/** Statuses documented in "Asset–Finance–Marketplace Flow" (/docs.html). */
export const offerStatusSchema = z.enum(['active', 'sold', 'cancelled', 'unavailable']);

export const offerSchema = z.object({
  id: z.number().int().positive(),
  sellerId: z.number().int().positive(),
  itemType: itemTypeSchema,
  itemId: z.number().int().positive(),
  price: z.number().positive(),
  description: z.string(),
  status: offerStatusSchema,
  createdAt: isoDateTime,
  updatedAt: isoDateTime,
  details: z.record(z.string(), z.unknown()).optional(),
  sellerLabel: z.string().optional(),
});

export const marketplaceTransactionSchema = z.object({
  id: z.number().int().positive(),
  offerId: z.number().int().positive(),
  sellerId: z.number().int().positive(),
  buyerId: z.number().int().positive(),
  itemType: itemTypeSchema,
  itemId: z.number().int().positive(),
  price: z.number().positive(),
  status: z.string(),
  createdAt: isoDateTime,
});

export const offerResponseSchema = successEnvelope(z.object({ offer: offerSchema }));
export const offerListResponseSchema = successEnvelope(
  z.object({ offers: z.array(offerSchema), total: z.number().int().nonnegative().optional() }),
);
export const purchaseResponseSchema = successEnvelope(z.object({ transaction: marketplaceTransactionSchema }));
export const cancelOfferResponseSchema = successEnvelope(z.object({ message: z.string() }));

export type ItemType = z.infer<typeof itemTypeSchema>;
export type OfferStatus = z.infer<typeof offerStatusSchema>;
export type Offer = z.infer<typeof offerSchema>;
export type MarketplaceTransaction = z.infer<typeof marketplaceTransactionSchema>;
