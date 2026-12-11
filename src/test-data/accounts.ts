import type { Credentials } from '@api/clients/auth.client';

/**
 * Accounts that exist in every Rolnopol instance, listed in /docs.html ("Demo Accounts").
 * The passwords are public. All tests share these accounts, so a test that changes data registers its own
 * user (see `user.factory.ts`). The only exception is the `demoFarmer` fixture, which undoes the changes.
 */
export const demoAccounts = {
  /** Has sample fields, staff, animals and money; the lists are long enough to be split into pages. */
  farmer: { email: 'demo@example.com', password: 'demo123' },
  /** Has sample fields, staff, animals and money. */
  secondFarmer: { email: 'test@example.com', password: 'brownPass123' },
  thirdFarmer: { email: 'john.doe@example.com', password: 'johndoe123' },
  /** Has no farm data. */
  emptyUser: { email: 'emptyuser@rolnopol.demo.pl', password: 'demoPass123' },
} as const satisfies Record<string, Credentials>;
