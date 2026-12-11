import { env } from '@config/env';
import { AssignmentsPage } from '@pages/assignments.page';
import { HeaderComponent } from '@pages/components/header.component';
import { FarmPage } from '@pages/farm.page';
import { LoginPage } from '@pages/login.page';
import { ProfilePage } from '@pages/profile.page';
import { test as apiTest, type TestUser } from './api.fixture';

interface UiFixtures {
  header: HeaderComponent;
  loginPage: LoginPage;
  profilePage: ProfilePage;
  farmPage: FarmPage;
  assignmentsPage: AssignmentsPage;
  /** Logs the browser in with the user's API session, without going through the login form. */
  loginAs: (user: TestUser) => Promise<void>;
}

/** API fixtures extended with Page Objects and a quick browser login. */
export const test = apiTest.extend<UiFixtures>({
  header: async ({ page }, use) => {
    await use(new HeaderComponent(page));
  },

  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },

  profilePage: async ({ page }, use) => {
    await use(new ProfilePage(page));
  },

  farmPage: async ({ page }, use) => {
    await use(new FarmPage(page));
  },

  assignmentsPage: async ({ page }, use) => {
    await use(new AssignmentsPage(page));
  },

  loginAs: async ({ context }, use) => {
    await use(async (user) => {
      // The same cookies the app sets after a login through the form
      const cookies = {
        rolnopolToken: user.token,
        rolnopolIsLogged: 'true',
        rolnopolUserLabel: user.displayedName,
        rolnopolUserId: String(user.id),
      };
      await context.addCookies(Object.entries(cookies).map(([name, value]) => ({ name, value, url: env.BASE_URL })));
    });
  },
});

export { expect } from '@playwright/test';
