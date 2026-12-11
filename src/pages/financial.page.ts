import type { Locator, Page } from '@playwright/test';
import type { PaymentCard } from '@test-data/cards';

export interface IncomeForm {
  /** Exactly as the user types it, because the decimal separator matters. */
  amount: string;
  category: string;
  description: string;
  card: PaymentCard;
}

/** "Financial Tracking": balance, statistics and transaction history of the logged-in user. */
export class FinancialPage {
  static readonly path = '/financial.html';

  readonly balance: Locator;
  readonly notifications: Locator;
  /** Whole history section: the table, or a message shown instead of it. */
  readonly history: Locator;
  /** Transactions on the current page of the history, newest first. */
  readonly transactions: Locator;
  readonly pageInfo: Locator;
  readonly previousPageButton: Locator;
  readonly nextPageButton: Locator;
  private readonly transactionFormHeader: Locator;
  private readonly transactionForm: Locator;

  constructor(private readonly page: Page) {
    this.balance = page.locator('#current-balance');
    this.notifications = page.getByRole('alert');
    this.history = page.locator('#transactions-container');
    this.transactions = this.history.locator('tbody').getByRole('row');
    this.pageInfo = page.locator('#page-info');
    this.previousPageButton = page.getByRole('button', { name: 'Previous' });
    this.nextPageButton = page.getByRole('button', { name: 'Next' });
    this.transactionFormHeader = page.getByRole('button', { name: 'Add New Transaction' });
    this.transactionForm = page.locator('#transaction-form');
  }

  async goto(): Promise<void> {
    await this.page.goto(FinancialPage.path);
  }

  /** Fills in the "Add New Transaction" form and submits it with Enter, without leaving the amount field. */
  async submitIncomeWithEnter({ amount, category, description, card }: IncomeForm): Promise<void> {
    await this.transactionFormHeader.click();
    await this.transactionForm.locator('[data-type="income"]').click();
    // The labels of this form are not linked to its fields, hence the ids
    await this.transactionForm.locator('#transaction-category').selectOption(category);
    await this.transactionForm.locator('#transaction-card-number').fill(card.cardNumber);
    await this.transactionForm.locator('#transaction-cvv').fill(card.cvv);
    await this.transactionForm.locator('#transaction-description').fill(description);
    const amountInput = this.transactionForm.locator('#transaction-amount');
    await amountInput.fill(amount);
    await amountInput.press('Enter');
  }

  statistic(label: 'Income' | 'Expenses' | 'Transactions' | 'Net'): Locator {
    return this.page.locator('.stat-item').filter({ hasText: label }).locator('.stat-value');
  }
}
