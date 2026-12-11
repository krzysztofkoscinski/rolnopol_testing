import { expect, test } from '@fixtures/ui.fixture';
import { buildAnimal, buildField, buildStaff } from '@test-data/factories/farm.factory';

/**
 * Scenario 2: farm setup, as documented in /docs.html
 * ("End-to-End Scenarios", "Register and Set Up Farm").
 */

test.describe('Farm setup', { tag: '@farm' }, () => {
  test.beforeEach(async ({ user, loginAs }) => {
    await loginAs(user);
  });

  test(
    'FARM-01: new user sets up a farm and sees it in the overview',
    { tag: '@smoke' },
    async ({ farmPage, assignmentsPage }) => {
      const field = buildField();
      const staff = buildStaff();
      const animal = buildAnimal();
      const staffName = `${staff.name} ${staff.surname}`;
      await farmPage.goto();

      await test.step('add a field, a staff member and animals', async () => {
        await farmPage.addField(field);
        await expect(farmPage.fields.item(field.name)).toContainText(`${field.area} ha`);

        await farmPage.addStaff(staff);
        await expect(farmPage.staff.item(staffName)).toContainText('Unassigned');

        await farmPage.addAnimal(animal, field.name);
        await expect(farmPage.animals.item(animal.type)).toContainText(field.name);
      });

      await test.step('assign the staff member to the field', async () => {
        await assignmentsPage.goto();
        await assignmentsPage.assign(staff, field);
        await expect(assignmentsPage.assignments).toContainText(staffName);
      });

      await test.step('review the farm overview', async () => {
        await farmPage.goto();

        const fieldItem = farmPage.fields.item(field.name);
        await expect(fieldItem).toContainText(staffName);
        await expect(fieldItem).toContainText(`${animal.amount} ${animal.type}`, { ignoreCase: true });
        await expect(farmPage.staff.item(staffName)).toContainText(field.name);
        // An array accepts extra matches: the app sometimes lists an animal twice (BUG-07, covered by FARM-03)
        await expect(farmPage.animals.item(animal.type)).toContainText([field.name]);
      });
    },
  );

  test('FARM-02: overview lists all resources and sums them up', async ({ user, farmPage }) => {
    const fields = [buildField({ name: 'North Meadow', area: 10.5 }), buildField({ name: 'South Orchard', area: 4 })];
    const staff = buildStaff();
    const animals = [buildAnimal({ type: 'cow', amount: 5 }), buildAnimal({ type: 'goat', amount: 7 })];
    for (const field of fields) {
      (await user.api.farm.createField(field)).data();
    }
    for (const animal of animals) {
      (await user.api.farm.createAnimal(animal)).data();
    }
    (await user.api.farm.createStaff(staff)).data();

    await farmPage.goto();

    await expect(farmPage.fields.items).toHaveCount(fields.length);
    await expect(farmPage.fields.items).toContainText(fields.map(({ name }) => name));
    await expect(farmPage.staff.items).toHaveCount(1);
    await expect(farmPage.staff.items).toContainText([`${staff.name} ${staff.surname}`]);
    // No count here: the app lists these animals twice (BUG-07, covered by FARM-03)
    await expect(farmPage.animals.items).toContainText(animals.map(({ type }) => type));
    await expect(farmPage.total('Fields')).toHaveText('2');
    await expect(farmPage.total('Staff')).toHaveText('1');
    await expect(farmPage.total('Animals')).toHaveText('12');
    await expect(farmPage.total('Area (ha)')).toHaveText('14.5');
  });

  test('FARM-03: overview lists each animal group once', async ({ user, farmPage }) => {
    test.fail(true, 'BUG-07: animals that are not placed on a field are listed twice.');
    const animal = buildAnimal();
    (await user.api.farm.createAnimal(animal)).data();

    await farmPage.goto();

    // The header is filled in after the lists, so from here on the list no longer changes
    await expect(farmPage.total('Animals')).toHaveText(String(animal.amount));
    await expect(farmPage.animals.item(animal.type)).toHaveCount(1);
  });
});
