import type { BrowserContext } from '@playwright/test';
import { env } from '@config/env';
import { AssignmentsPage } from '@pages/assignments.page';
import { HeaderComponent } from '@pages/components/header.component';
import { FarmPage } from '@pages/farm.page';
import { FinancialPage } from '@pages/financial.page';
import { LoginPage } from '@pages/login.page';
import { MarketplacePage } from '@pages/marketplace.page';
import { ProfilePage } from '@pages/profile.page';
import { test as apiTest, type TestUser } from './api.fixture';

/** What the browser needs to know about a logged-in user. */
export type BrowserUser = Pick<TestUser, 'id' | 'token' | 'displayedName'>;

interface UiFixtures {
  header: HeaderComponent;
  loginPage: LoginPage;
  profilePage: ProfilePage;
  farmPage: FarmPage;
  financialPage: FinancialPage;
  assignmentsPage: AssignmentsPage;
  /** Logs the browser in with the user's API session, without going through the login form. */
  loginAs: (user: BrowserUser) => Promise<void>;
  /** Opens the marketplace in a separate browser session, so that several users can trade in one test. */
  openMarketplaceAs: (user: TestUser) => Promise<MarketplacePage>;
}

/** The same cookies the app sets after a login through the form. */
function sessionCookies(user: BrowserUser) {
  const cookies = {
    rolnopolToken: user.token,
    rolnopolIsLogged: 'true',
    rolnopolUserLabel: user.displayedName,
    rolnopolUserId: String(user.id),
  };
  return Object.entries(cookies).map(([name, value]) => ({ name, value, url: env.BASE_URL }));
}

/**
 * Blocks requests to other hosts. The app loads its icons from a CDN, and a slow CDN
 * delays the page load enough to time out tests that have nothing to do with it.
 */
async function blockExternalRequests(context: BrowserContext): Promise<void> {
  const appOrigin = new URL(env.BASE_URL).origin;
  await context.route(
    (url) => url.origin !== appOrigin,
    (route) => route.abort(),
  );
}

/** API fixtures extended with Page Objects and a quick browser login. */
export const test = apiTest.extend<UiFixtures>({
  context: async ({ context }, use) => {
    await blockExternalRequests(context);
    await use(context);
  },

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

  financialPage: async ({ page }, use) => {
    await use(new FinancialPage(page));
  },

  assignmentsPage: async ({ page }, use) => {
    await use(new AssignmentsPage(page));
  },

  loginAs: async ({ context }, use) => {
    await use(async (user) => {
      await context.addCookies(sessionCookies(user));
    });
  },

  openMarketplaceAs: async ({ browser }, use) => {
    const contexts: BrowserContext[] = [];

    await use(async (user) => {
      const context = await browser.newContext();
      contexts.push(context);
      await blockExternalRequests(context);
      await context.addCookies(sessionCookies(user));
      const marketplace = new MarketplacePage(await context.newPage());
      await marketplace.goto();
      return marketplace;
    });

    await Promise.all(contexts.map((context) => context.close()));
  },
});

export { expect } from '@playwright/test';
