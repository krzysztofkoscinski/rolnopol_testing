import { expect, test } from '@fixtures/mock.fixture';
import { buildHistory, mockedUser } from '@mocks/financial.mock';
import { testCards } from '@test-data/cards';

/**
 * Scenario 5: balance and transaction history ("Financial Operations" in /docs.html).
 * The API is mocked, so these tests cover only how the frontend presents what it receives.
 */

test.describe('Balance and transaction history', { tag: '@finance' }, () => {
  const history = buildHistory([
    { type: 'income', amount: 13_000, category: 'general', description: 'Top-up', timestamp: '2026-03-02T12:00:00Z' },
    { type: 'expense', amount: 654.4, category: 'crops', description: 'Seeds', timestamp: '2026-03-05T12:00:00Z' },
  ]);

  test.beforeEach(async ({ loginAs }) => {
    await loginAs(mockedUser);
  });

  test('FIN-02: balance, statistics and history are shown', async ({ financialApi, financialPage }) => {
    await financialApi.serveHistory(history);

    await financialPage.goto();

    await expect(financialPage.balance).toHaveText('12 345,60 ROL');
    await expect(financialPage.statistic('Income')).toHaveText('13 000,00');
    await expect(financialPage.statistic('Expenses')).toHaveText('654,40');
    await expect(financialPage.statistic('Net')).toHaveText('12 345,60');
    await expect(financialPage.statistic('Transactions')).toHaveText('2');
    await expect(financialPage.transactions).toHaveCount(2);
    await expect(financialPage.transactions.nth(0).getByRole('cell')).toHaveText([
      /5\.03\.2026/,
      'expense',
      'crops',
      'Seeds',
      '-654,40 ROL',
      '12 345,60 ROL',
    ]);
    await expect(financialPage.transactions.nth(1).getByRole('cell')).toHaveText([
      /2\.03\.2026/,
      'income',
      'general',
      'Top-up',
      '+13 000,00 ROL',
      '13 000,00 ROL',
    ]);
  });

  test('FIN-03: new account shows a zero balance and an empty history', async ({ financialApi, financialPage }) => {
    await financialApi.serveHistory([]);

    await financialPage.goto();

    await expect(financialPage.balance).toHaveText('0,00 ROL');
    await expect(financialPage.history).toHaveText('No transactions found');
    await expect(financialPage.nextPageButton).toBeHidden();
  });

  test('FIN-04: long history is split into pages', async ({ financialApi, financialPage }) => {
    const entries = Array.from({ length: 45 }, (_, index) => ({
      type: 'income' as const,
      amount: 10,
      category: 'general',
      description: `Transaction ${index + 1}`,
      timestamp: '2026-03-02T12:00:00Z',
    }));
    await financialApi.serveHistory(buildHistory(entries));

    await financialPage.goto();

    await expect(financialPage.transactions).toHaveCount(20);
    await expect(financialPage.transactions.first()).toContainText('Transaction 45');
    await expect(financialPage.pageInfo).toHaveText('Page 1 of 3 (45 total)');
    await expect(financialPage.previousPageButton).toBeDisabled();

    await financialPage.nextPageButton.click();
    await expect(financialPage.transactions.first()).toContainText('Transaction 25');

    await financialPage.nextPageButton.click();
    await expect(financialPage.transactions).toHaveCount(5);
    await expect(financialPage.transactions.last()).toContainText('Transaction 1');
    await expect(financialPage.pageInfo).toHaveText('Page 3 of 3 (45 total)');
    await expect(financialPage.nextPageButton).toBeDisabled();
  });

  test('FIN-05: history error is reported and leaves the balance visible', async ({ financialApi, financialPage }) => {
    await financialApi.serveHistory(history);
    await financialApi.fail('transactions');

    await financialPage.goto();

    await expect(financialPage.history).toContainText('Failed to load transactions');
    await expect(financialPage.balance).toHaveText('12 345,60 ROL');
  });

  test('FIN-06: account error is reported and leaves the history visible', async ({ financialApi, financialPage }) => {
    await financialApi.serveHistory(history);
    await financialApi.fail('account');

    await financialPage.goto();

    await expect(financialPage.notifications.filter({ hasText: 'Failed to load account' })).toBeVisible();
    await expect(financialPage.transactions).toHaveCount(2);
  });

  const decimalAmounts = [
    {
      id: 'FIN-07',
      separator: 'comma',
      typed: '10,55',
      knownBug: 'BUG-06: submitted with Enter, an amount typed with a comma loses its decimals (10 instead of 10.55).',
    },
    { id: 'FIN-08', separator: 'dot', typed: '10.55' },
  ];

  for (const { id, separator, typed, knownBug } of decimalAmounts) {
    test(
      `${id}: amount typed with a decimal ${separator} is sent in full`,
      { annotation: knownBug ? [{ type: 'known bug', description: knownBug }] : [] },
      async ({ financialApi, financialPage }) => {
        test.fail(knownBug !== undefined, knownBug);
        await financialApi.serveHistory([]);
        await financialPage.goto();

        await financialPage.submitIncomeWithEnter({
          amount: typed,
          category: 'general',
          description: 'Top-up',
          card: testCards.visa,
        });

        await expect(financialPage.notifications).toContainText('Transaction added successfully');
        expect(financialApi.submittedAmounts).toEqual([10.55]);
      },
    );
  }
});
