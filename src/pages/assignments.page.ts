import type { Locator, Page } from '@playwright/test';
import type { NewField, NewStaff } from '@api/clients/farm.client';

/** "Assign" tab of the farm management pages: which staff member works on which field. */
export class AssignmentsPage {
  static readonly path = '/staff-fields-assign.html';

  readonly assignments: Locator;
  private readonly staffSummary: Locator;
  private readonly newAssignmentButton: Locator;
  private readonly dialog: Locator;

  constructor(private readonly page: Page) {
    this.assignments = page.locator('#assignmentsGrid');
    this.staffSummary = page.locator('#staffAssignmentSummary');
    this.newAssignmentButton = page.getByRole('button', { name: 'New Assignment' });
    this.dialog = page.locator('#assignModal');
  }

  async goto(): Promise<void> {
    await this.page.goto(AssignmentsPage.path);
    // The dialog takes its options from data loaded at this point, so opening it earlier leaves it empty
    await this.staffSummary.filter({ hasNotText: 'Loading' }).waitFor();
  }

  async assign(staff: Pick<NewStaff, 'name' | 'surname'>, field: Pick<NewField, 'name' | 'area'>): Promise<void> {
    await this.newAssignmentButton.click();
    await this.dialog.getByLabel('Field').selectOption({ label: `${field.name} (${field.area} ha)` });
    await this.dialog.getByLabel('Staff').selectOption({ label: `${staff.name} ${staff.surname}` });
    await this.dialog.getByRole('button', { name: 'Assign Staff' }).click();
  }
}
