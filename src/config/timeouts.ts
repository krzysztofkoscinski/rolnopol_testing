/**
 * Limit for a single top-up or purchase. One takes 2-6 s, but the server handles all of them
 * one by one, so parallel tests also wait for each other's operations.
 */
export const MONEY_OPERATION_TIMEOUT = 30_000;
