import type { APIResponse } from '@playwright/test';
import { z } from 'zod';
import { errorResponseSchema } from './schemas/common.schema';

/**
 * Result of one API call. Status and raw body are always available, so negative
 * tests can assert on them. `data()` and `error()` validate the body against the
 * success or error contract and fail with a message that shows the actual response.
 */
export class ApiResponse<S extends z.ZodType> {
  private constructor(
    readonly status: number,
    readonly body: unknown,
    private readonly schema: S,
    private readonly label: string,
  ) {}

  static async from<S extends z.ZodType>(response: APIResponse, schema: S, label: string): Promise<ApiResponse<S>> {
    const text = await response.text();
    let body: unknown = text;
    try {
      body = JSON.parse(text);
    } catch {
      // Not JSON: keep the raw text so it shows up in error messages.
    }
    return new ApiResponse(response.status(), body, schema, label);
  }

  get ok(): boolean {
    return this.status >= 200 && this.status < 300;
  }

  /** Success payload, validated against the endpoint's contract. */
  data(): z.output<S> {
    if (!this.ok) {
      throw new Error(`${this.label} failed with HTTP ${this.status}: ${this.describeBody()}`);
    }
    const result = this.schema.safeParse(this.body);
    if (!result.success) {
      throw new Error(
        `${this.label} response does not match its contract:\n${z.prettifyError(result.error)}\nBody: ${this.describeBody()}`,
      );
    }
    return result.data;
  }

  /** Error message of a failed call, validated against the common error contract. */
  error(): string {
    if (this.ok) {
      throw new Error(`${this.label} was expected to fail but returned HTTP ${this.status}: ${this.describeBody()}`);
    }
    return errorResponseSchema.parse(this.body).error;
  }

  private describeBody(): string {
    return typeof this.body === 'string' ? this.body : JSON.stringify(this.body);
  }
}
