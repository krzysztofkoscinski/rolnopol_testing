import type { Locator, Page } from '@playwright/test';
import type { Credentials } from '@api/clients/auth.client';

export class LoginPage {
  static readonly path = '/login.html';

  /** Error shown after a rejected login, or next to a field that fails validation. */
  readonly error: Locator;
  private readonly emailInput: Locator;
  private readonly passwordInput: Locator;
  private readonly submitButton: Locator;

  constructor(private readonly page: Page) {
    this.error = page.getByRole('alert');
    this.emailInput = page.getByLabel('Email');
    this.passwordInput = page.getByLabel('Password');
    this.submitButton = page.getByTestId('login-submit-btn');
  }

  async goto(): Promise<void> {
    await this.page.goto(LoginPage.path);
  }

  async login({ email, password }: Credentials): Promise<void> {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.submitButton.click();
  }
}
