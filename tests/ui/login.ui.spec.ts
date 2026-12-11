import type { BrowserContext } from '@playwright/test';
import { expect, test } from '@fixtures/ui.fixture';
import { LoginPage } from '@pages/login.page';
import { ProfilePage } from '@pages/profile.page';
import { buildUser } from '@test-data/factories/user.factory';

/**
 * Scenario 1: login and session, as documented in /docs.html
 * ("Key User Flows", "Registration & Login").
 */

async function sessionToken(context: BrowserContext): Promise<string | undefined> {
  return (await context.cookies()).find(({ name }) => name === 'rolnopolToken')?.value;
}

test.describe('Login and session', { tag: '@auth' }, () => {
  test(
    'AUTH-01: registered user logs in and lands on their profile',
    { tag: '@smoke' },
    async ({ user, page, context, loginPage, profilePage, header }) => {
      await loginPage.goto();
      await loginPage.login(user);

      await expect(page).toHaveURL(ProfilePage.path);
      await expect(profilePage.displayedName).toHaveText(user.displayedName);
      await expect(profilePage.email).toHaveText(user.email);
      await expect(header.profileLink).toContainText(`Welcome, ${user.displayedName}`);
      expect(await sessionToken(context)).toBeTruthy();
    },
  );

  test('AUTH-02: wrong password is rejected', async ({ user, page, context, loginPage }) => {
    await loginPage.goto();
    await loginPage.login({ email: user.email, password: `${user.password}-wrong` });

    await expect(loginPage.error).toContainText('Invalid credentials');
    await expect(page).toHaveURL(LoginPage.path);
    expect(await sessionToken(context)).toBeUndefined();
  });

  test('AUTH-03: unregistered email gets the same error as a wrong password', async ({ page, context, loginPage }) => {
    await loginPage.goto();
    await loginPage.login(buildUser());

    await expect(loginPage.error).toContainText('Invalid credentials');
    await expect(page).toHaveURL(LoginPage.path);
    expect(await sessionToken(context)).toBeUndefined();
  });

  test('AUTH-04: malformed email is rejected by the form', async ({ page, context, loginPage }) => {
    await loginPage.goto();
    await loginPage.login(buildUser({ email: 'not-an-email' }));

    await expect(loginPage.error).toHaveText('Please enter a valid email address');
    await expect(page).toHaveURL(LoginPage.path);
    expect(await sessionToken(context)).toBeUndefined();
  });

  test('AUTH-05: profile requires a login', async ({ page, profilePage }) => {
    await profilePage.goto();

    await expect(page).toHaveURL(LoginPage.path);
  });

  test('AUTH-06: logout ends the session', async ({ user, loginAs, page, context, profilePage, header }) => {
    await loginAs(user);
    await profilePage.goto();
    await expect(header.profileLink).toBeVisible();

    await header.logout();

    await expect(header.loginLink).toBeVisible();
    expect(await sessionToken(context)).toBeUndefined();
    const profile = await user.api.auth.getProfile();
    expect(profile.status, 'old token is no longer accepted').toBe(403);
    await profilePage.goto();
    await expect(page).toHaveURL(LoginPage.path);
  });
});
