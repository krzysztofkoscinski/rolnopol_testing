import { test as base } from '@playwright/test';
import { RolnopolApi } from '@api/rolnopol-api';
import { demoAccounts } from '@test-data/accounts';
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
  /**
   * Existing demo account with a long list of resources. All tests share it, so only one test may change it.
   * Changed fields get their original values back after the test, even if it fails.
   */
  demoFarmer: TestUser;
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

  demoFarmer: async ({ request, anonymousApi }, use) => {
    const logIn = async () => {
      const { user, token } = (await anonymousApi.auth.login(demoAccounts.farmer)).data();
      return { user, token, api: new RolnopolApi(request, token) };
    };
    const { user, token, api } = await logIn();
    const originalFields = (await api.farm.listFields()).data();

    await use({
      ...demoAccounts.farmer,
      id: user.id,
      displayedName: user.displayedName,
      token,
      api,
    });

    // A login in the test ends the earlier session, because the app keeps only one per user
    const { api: cleanupApi } = await logIn();
    const currentFields = (await cleanupApi.farm.listFields()).data();
    for (const { id, name, area, district = null } of originalFields) {
      const current = currentFields.find((field) => field.id === id);
      if (current?.name !== name || current.area !== area || (current.district ?? null) !== district) {
        (await cleanupApi.farm.updateField(id, { name, area, district })).data();
      }
    }
  },
});

export { expect } from '@playwright/test';
