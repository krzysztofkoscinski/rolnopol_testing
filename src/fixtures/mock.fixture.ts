import { FinancialApiMock } from '@mocks/financial.mock';
import { test as uiTest } from './ui.fixture';

interface MockFixtures {
  financialApi: FinancialApiMock;
}

/** UI fixtures extended with API mocks, for tests of the frontend alone. */
export const test = uiTest.extend<MockFixtures>({
  financialApi: async ({ page }, use) => {
    await use(new FinancialApiMock(page));
  },
});

export { expect } from '@playwright/test';
