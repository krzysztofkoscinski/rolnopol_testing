import type { Locator, Page } from '@playwright/test';

export class ProfilePage {
  static readonly path = '/profile.html';

  readonly displayedName: Locator;
  readonly email: Locator;

  constructor(private readonly page: Page) {
    this.displayedName = page.getByTestId('displayed-name');
    this.email = page.getByTestId('email-value');
  }

  async goto(): Promise<void> {
    await this.page.goto(ProfilePage.path);
  }
}
