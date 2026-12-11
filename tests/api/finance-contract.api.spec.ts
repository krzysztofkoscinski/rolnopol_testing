import { expect, test } from '@fixtures/api.fixture';

/**
 * Checks the responses that the mocked finance tests (scenario 5) imitate. If the API changes,
 * this test fails and shows that the mocks are out of date.
 */

test.describe('Finance contract', { tag: '@finance' }, () => {
  test('FIN-01: account, statistics and history agree after a top-up', { tag: '@smoke' }, async ({ createUser }) => {
    const amount = 100.5;
    const { api } = await createUser({ balance: amount });

    const { account } = (await api.financial.getAccount()).data();
    const { statistics } = (await api.financial.getStatistics()).data();
    const { transactions, total } = (await api.financial.listTransactions()).data();

    expect(account.balance).toBe(amount);
    expect(statistics).toMatchObject({
      currentBalance: amount,
      totalIncome: amount,
      totalExpenses: 0,
      transactionCount: 1,
    });
    expect(total).toBe(1);
    expect(transactions).toEqual([
      expect.objectContaining({ type: 'income', amount, balanceBefore: 0, balanceAfter: amount }),
    ]);
  });
});
