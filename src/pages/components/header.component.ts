import type { Locator, Page } from '@playwright/test';

/** Navigation bar shared by all pages. */
export class HeaderComponent {
  /** Shows "Welcome, <displayed name>" to a logged-in user. */
  readonly profileLink: Locator;
  readonly loginLink: Locator;
  private readonly logoutButton: Locator;

  constructor(page: Page) {
    // Scoped by id: only some pages give the header a test id, and the profile page has a second logout button
    const header = page.locator('#header-component');
    this.profileLink = header.getByRole('link', { name: 'Profile' });
    this.loginLink = header.getByRole('link', { name: 'Login' });
    this.logoutButton = header.getByTestId('logout-btn');
  }

  async logout(): Promise<void> {
    await this.logoutButton.click();
  }
}
