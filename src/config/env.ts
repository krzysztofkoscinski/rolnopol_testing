import path from 'node:path';
import dotenv from 'dotenv';
import { z } from 'zod';

/**
 * Loads and validates environment configuration once, at startup.
 *
 * Precedence (highest first): real environment variables, `.env.<TEST_ENV>`, `.env`.
 * dotenv never overrides a variable that is already set, so CI can inject values directly.
 */
const rootDir = path.resolve(import.meta.dirname, '../..');
const testEnv = process.env.TEST_ENV;

if (testEnv) {
  dotenv.config({ path: path.join(rootDir, `.env.${testEnv}`), quiet: true });
}
dotenv.config({ path: path.join(rootDir, '.env'), quiet: true });

const envSchema = z.object({
  TEST_ENV: z.enum(['local', 'docker', 'ci']).default('local'),
  BASE_URL: z.url().default('http://localhost:3000'),
  API_VERSION: z.enum(['v1']).default('v1'),
  SYNTHETIC_TOKEN: z.string().min(1).optional(),
  WORKERS: z.coerce.number().int().positive().optional(),
  CI: z.stringbool().default(false),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  throw new Error(`Invalid test environment configuration:\n${z.prettifyError(parsed.error)}`);
}

const raw = parsed.data;

export const env = {
  ...raw,
  BASE_URL: raw.BASE_URL.replace(/\/+$/, ''),
  API_URL: `${raw.BASE_URL.replace(/\/+$/, '')}/api/${raw.API_VERSION}/`,
} as const;

export type Env = typeof env;
