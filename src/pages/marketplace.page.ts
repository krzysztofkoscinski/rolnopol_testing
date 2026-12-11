import type { Locator, Page } from '@playwright/test';
import type { Field } from '@api/schemas/farm.schema';

/** A purchase takes 4-6 s, and longer when parallel tests buy at the same time, because the server queues them. */
const PURCHASE_TIMEOUT = 30_000;

export class MarketplacePage {
  static readonly path = '/marketplace.html';

  readonly balance: Locator;
  readonly notification: Locator;
  readonly transactions: Locator;
  private readonly tabs: Locator;
  private readonly offers: Locator;
  private readonly offersFilter: Locator;
  private readonly myOffers: Locator;
  private readonly offerForm: Locator;
  private readonly confirmButton: Locator;

  constructor(private readonly page: Page) {
    this.balance = page.locator('#userBalance');
    this.notification = page.getByRole('alert');
    this.transactions = page.locator('#transactionsList .transaction-item');
    this.tabs = page.locator('.marketplace-tabs');
    this.offers = page.locator('#browseOffers .offer-card');
    this.offersFilter = page.getByPlaceholder('Filter offers');
    this.myOffers = page.locator('#myOffers .offer-card');
    this.offerForm = page.locator('#createOfferForm');
    this.confirmButton = page.getByTestId('confirmation-modal-confirm');
  }

  async goto(): Promise<void> {
    // The page requests statistics once the user's items and offers are loaded.
    // Before that, the offer form has no items to choose from and does not fill them in later.
    await Promise.all([this.page.waitForRequest('**/api/v1/statistics'), this.page.goto(MarketplacePage.path)]);
  }

  /** Offer of another user, in the "Browse Offers" tab. The list is paginated, so use `filterOffers` first. */
  offer(itemName: string): Locator {
    return this.offers.filter({ hasText: itemName });
  }

  /** The user's own offer, in the "My Offers" tab. */
  myOffer(itemName: string): Locator {
    return this.myOffers.filter({ hasText: itemName });
  }

  async filterOffers(text: string): Promise<void> {
    await this.offersFilter.fill(text);
  }

  async openMyOffers(): Promise<void> {
    await this.openTab('My Offers');
  }

  async openTransactions(): Promise<void> {
    await this.openTab('Transaction History');
  }

  async createFieldOffer(field: Pick<Field, 'name' | 'area'>, price: number): Promise<void> {
    await this.openTab('Create Offer');
    await this.offerForm.getByLabel('Item Type').selectOption('field');
    await this.offerForm
      .getByLabel('Item', { exact: true })
      .selectOption({ label: `${field.name} (${field.area} ha)` });
    await this.offerForm.getByLabel('Price (ROL)').fill(String(price));
    await this.offerForm.getByRole('button', { name: 'Create Offer' }).click();
  }

  /** Buys an offer, confirms the purchase and waits until the server accepts or rejects it. */
  async buy(itemName: string): Promise<void> {
    await this.offer(itemName).getByRole('button', { name: 'Buy Now' }).click();
    await Promise.all([
      this.page.waitForResponse('**/api/v1/marketplace/buy', { timeout: PURCHASE_TIMEOUT }),
      this.confirmButton.click(),
    ]);
  }

  private async openTab(name: string): Promise<void> {
    await this.tabs.getByRole('button', { name }).click();
  }
}
