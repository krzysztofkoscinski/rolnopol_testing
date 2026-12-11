import type { APIRequestContext } from '@playwright/test';
import { env } from '@config/env';
import type { z } from 'zod';
import { ApiResponse } from './api-response';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/**
 * Shared transport for all endpoint clients. URLs are resolved against `env.API_URL`
 * rather than the project's baseURL, so the same clients work in API and UI projects.
 */
export abstract class BaseApiClient {
  constructor(
    private readonly request: APIRequestContext,
    private readonly token?: string,
  ) {}

  /** `path` is relative to the API root, without a leading slash (e.g. `marketplace/buy`). */
  protected async send<S extends z.ZodType>(
    method: HttpMethod,
    path: string,
    schema: S,
    data?: unknown,
    options: { timeout?: number } = {},
  ): Promise<ApiResponse<S>> {
    const url = new URL(path, env.API_URL).toString();
    const response = await this.request.fetch(url, {
      ...options,
      method,
      data,
      headers: this.token ? { token: this.token } : {},
    });
    return ApiResponse.from(response, schema, `${method} /${path}`);
  }
}
