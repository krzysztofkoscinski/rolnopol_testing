import { test as base } from '@playwright/test';
import { RolnopolApi } from '@api/rolnopol-api';
import { buildUser, type UserData } from '@test-data/factories/user.factory';

/** A freshly registered user with an API client already authenticated as that user. */
export interface TestUser extends UserData {
  id: number;
  token: string;
  api: RolnopolApi;
}

export interface CreateUserOptions extends Partial<UserData> {
  /** Starting balance in ROL, added with a test-card top-up. Defaults to 0. */
  balance?: number;
}

interface ApiFixtures {
  /** API client without a token. */
  anonymousApi: RolnopolApi;
  /** Registers a new, isolated user. Call it once per user a test needs. */
  createUser: (options?: CreateUserOptions) => Promise<TestUser>;
  /** A new user with an empty account. */
  user: TestUser;
}

export const test = base.extend<ApiFixtures>({
  anonymousApi: async ({ request }, use) => {
    await use(new RolnopolApi(request));
  },

  createUser: async ({ request }, use) => {
    await use(async ({ balance = 0, ...overrides } = {}) => {
      const userData = buildUser(overrides);
      const session = (await new RolnopolApi(request).auth.register(userData)).data();
      const api = new RolnopolApi(request, session.token);

      if (balance > 0) {
        (await api.financial.topUp(balance)).data();
      }

      return { ...userData, id: session.user.id, token: session.token, api };
    });
  },

  user: async ({ createUser }, use) => {
    await use(await createUser());
  },
});

export { expect } from '@playwright/test';
