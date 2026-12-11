import type { Locator, Page } from '@playwright/test';

interface ResourcePanelOptions {
  heading: string;
  addButton: string;
  /** Id of the "add" dialog. The app gives its dialogs no role or test id. */
  dialogId: string;
}

/** One column of the farm overview (fields, staff or animals) with its "add" dialog. */
export class ResourcePanel {
  readonly items: Locator;
  private readonly root: Locator;
  private readonly dialog: Locator;

  constructor(
    page: Page,
    private readonly options: ResourcePanelOptions,
  ) {
    this.root = page
      .locator('.profile-card-modern')
      .filter({ has: page.getByRole('heading', { name: options.heading }) });
    this.items = this.root.getByRole('listitem');
    this.dialog = page.locator(`#${options.dialogId}`);
  }

  item(name: string): Locator {
    return this.items.filter({ hasText: name });
  }

  /** Filters the list by name. Long lists are split into pages, so an item may not be visible without it. */
  async search(text: string): Promise<void> {
    await this.root.getByPlaceholder('Search').fill(text);
  }

  /** Opens the "add" dialog, lets the caller fill it in, and submits it. */
  async add(fillIn: (dialog: Locator) => Promise<void>): Promise<void> {
    await this.root.getByRole('button', { name: this.options.addButton }).click();
    await fillIn(this.dialog);
    await this.dialog.getByRole('button', { name: this.options.addButton }).click();
  }
}
