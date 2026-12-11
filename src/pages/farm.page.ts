import type { Locator, Page } from '@playwright/test';
import type { NewAnimal, NewField, NewStaff } from '@api/clients/farm.client';
import { ResourcePanel } from './components/resource-panel.component';

/** Farm overview ("Staff & Fields Management"): fields, staff and animals of the logged-in user. */
export class FarmPage {
  static readonly path = '/staff-fields-main.html';

  readonly fields: ResourcePanel;
  readonly staff: ResourcePanel;
  readonly animals: ResourcePanel;

  constructor(private readonly page: Page) {
    this.fields = new ResourcePanel(page, { heading: 'Fields', addButton: 'Add Field', dialogId: 'addFieldModal' });
    this.staff = new ResourcePanel(page, { heading: 'Staff', addButton: 'Add Staff', dialogId: 'addStaffModal' });
    this.animals = new ResourcePanel(page, {
      heading: 'Animals',
      addButton: 'Add Animal',
      dialogId: 'addAnimalModal',
    });
  }

  async goto(): Promise<void> {
    await this.page.goto(FarmPage.path);
    // The page adds this search box and activates its "Add" buttons in one step, once all lists are loaded.
    // Before that, clicking the buttons does nothing.
    await this.page.getByPlaceholder('Search fields').waitFor();
  }

  /** Number in the page header. The app fills it in about 2 s after the page loads and does not refresh it later. */
  total(label: 'Fields' | 'Staff' | 'Animals' | 'Area (ha)'): Locator {
    return this.page.locator('.stat-item').filter({ hasText: label }).locator('.stat-number');
  }

  async addField({ name, area }: Pick<NewField, 'name' | 'area'>): Promise<void> {
    await this.fields.add(async (dialog) => {
      await dialog.getByLabel('Field Name').fill(name);
      await dialog.getByLabel('Area (ha)').fill(String(area));
    });
  }

  /** Changes the area of a field that is visible in the list. */
  async editFieldArea(fieldName: string, area: number): Promise<void> {
    await this.fields.item(fieldName).getByRole('button', { name: 'Edit Field' }).click();
    const dialog = this.page.locator('#editFieldModal');
    // The list of districts loads after the dialog opens. Saving earlier would clear the field's district.
    await dialog.locator('select:enabled').waitFor();
    await dialog.getByLabel('Area (ha)').fill(String(area));
    await dialog.getByRole('button', { name: 'Save' }).click();
  }

  async addStaff({ name, surname, age }: NewStaff): Promise<void> {
    await this.staff.add(async (dialog) => {
      await dialog.getByLabel('Name', { exact: true }).fill(name);
      await dialog.getByLabel('Surname').fill(surname);
      await dialog.getByLabel('Age').fill(String(age));
    });
  }

  async addAnimal({ type, amount }: Pick<NewAnimal, 'type' | 'amount'>, fieldName: string): Promise<void> {
    await this.animals.add(async (dialog) => {
      await dialog.getByLabel('Type').selectOption(type);
      await dialog.getByLabel('Amount').fill(String(amount));
      await dialog.getByLabel('Field (optional)').selectOption({ label: fieldName });
    });
  }
}
