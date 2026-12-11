import type { Field } from '@api/schemas/farm.schema';
import { expect, test } from '@fixtures/ui.fixture';

/**
 * Scenario 6: a farmer with an existing account and a large farm edits one of their fields
 * ("Resource & Farm Management" in /docs.html). Uses a demo account from the documentation.
 * Expected values are based on the state read before the change, because the documentation
 * promises sample data but does not list it.
 */

function lastOf(fields: Field[]): Field {
  const field = fields.at(-1);
  if (!field) {
    throw new Error('The demo account has no fields');
  }
  return field;
}

test.describe('Returning farmer', { tag: '@farm' }, () => {
  test('FARM-04: existing user changes the area of a field and sees it in the overview', async ({
    demoFarmer,
    loginPage,
    header,
    farmPage,
  }) => {
    const fieldsBefore = (await demoFarmer.api.farm.listFields()).data();
    const totalAreaBefore = fieldsBefore.reduce((sum, { area }) => sum + area, 0);
    const field = lastOf(fieldsBefore);
    const newArea = field.area + 10;

    await test.step('log in and check the initial state', async () => {
      await loginPage.goto();
      await loginPage.login(demoFarmer);
      await expect(header.profileLink).toContainText(`Welcome, ${demoFarmer.displayedName}`);

      await farmPage.goto();
      await farmPage.fields.search(field.name);
      await expect(farmPage.fields.item(field.name)).toContainText(`${field.area} ha`);
      await expect(farmPage.total('Area (ha)')).toHaveText(totalAreaBefore.toFixed(1));
    });

    await test.step('change the area of the field', async () => {
      await farmPage.editFieldArea(field.name, newArea);
      await expect(farmPage.fields.item(field.name)).toContainText(`${newArea} ha`);
    });

    await test.step('open the overview again and see the change', async () => {
      await farmPage.goto();
      await farmPage.fields.search(field.name);
      await expect(farmPage.fields.item(field.name)).toContainText(`${newArea} ha`);
      await expect(farmPage.total('Area (ha)')).toHaveText((totalAreaBefore + 10).toFixed(1));
      await expect(farmPage.total('Fields')).toHaveText(String(fieldsBefore.length));
    });
  });
});
