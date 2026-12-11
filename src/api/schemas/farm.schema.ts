import { z } from 'zod';
import { isoDateTime, successEnvelope } from './common.schema';

const ownedResource = z.object({
  id: z.number().int().positive(),
  userId: z.number().int().positive(),
});

export const fieldSchema = ownedResource.extend({
  name: z.string(),
  area: z.number().positive(),
  /** Missing in a new field without a district, null after such a field is edited on the page. */
  district: z.string().nullish(),
});

export const staffSchema = ownedResource.extend({
  name: z.string(),
  surname: z.string(),
  age: z.number().int().positive(),
});

export const animalSchema = ownedResource.extend({
  type: z.string(),
  amount: z.number().int().positive(),
  fieldId: z.number().int().optional(),
  createdAt: isoDateTime,
});

export const assignmentSchema = ownedResource.extend({
  fieldId: z.number().int().positive(),
  staffId: z.number().int().positive(),
  createdAt: isoDateTime,
});

export const fieldResponseSchema = successEnvelope(fieldSchema);
export const fieldListResponseSchema = successEnvelope(z.array(fieldSchema));
export const staffResponseSchema = successEnvelope(staffSchema);
export const animalResponseSchema = successEnvelope(animalSchema);
export const animalListResponseSchema = successEnvelope(z.array(animalSchema));
export const assignmentResponseSchema = successEnvelope(assignmentSchema);

export type Field = z.infer<typeof fieldSchema>;
export type Staff = z.infer<typeof staffSchema>;
export type Animal = z.infer<typeof animalSchema>;
export type Assignment = z.infer<typeof assignmentSchema>;
