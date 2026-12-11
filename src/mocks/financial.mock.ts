import type { Page, Route } from '@playwright/test';
import { type Account, type Statistics, type Transaction, transactionSchema } from '@api/schemas/financial.schema';
import type { User } from '@api/schemas/user.schema';

export type HistoryEntry = Pick<Transaction, 'type' | 'amount' | 'category' | 'description' | 'timestamp'>;
export type FinancialEndpoint = 'account' | 'stats' | 'transactions';

/** Exists only in mocked responses; the server does not know this user or the token. */
export const mockedUser = { id: 1, token: 'mocked-token', displayedName: 'Mocked Farmer' };

const roundToCents = (amount: number) => Math.round(amount * 100) / 100;

/** Turns entries (oldest first) into transactions with the balance before and after each of them. */
export function buildHistory(entries: HistoryEntry[]): Transaction[] {
  let balance = 0;
  return entries.map((entry, index) => {
    const balanceBefore = balance;
    balance = roundToCents(balance + (entry.type === 'income' ? entry.amount : -entry.amount));
    return { id: index + 1, referenceId: null, balanceBefore, balanceAfter: balance, ...entry };
  });
}

/**
 * Replaces the API behind the finance page, so its frontend can be tested without server data.
 * Payloads are typed with the same zod contracts that the API tests check against the real server.
 */
export class FinancialApiMock {
  /** Amounts of new transactions sent by the page. They are accepted, but not added to the served history. */
  readonly submittedAmounts: number[] = [];

  constructor(private readonly page: Page) {}

  /** Serves an account with the given history (oldest first). Balance and statistics are derived from it. */
  async serveHistory(history: Transaction[]): Promise<void> {
    const timestamp = '2026-01-01T12:00:00.000Z';
    const balance = history.at(-1)?.balanceAfter ?? 0;
    const sumOf = (type: Transaction['type']) =>
      roundToCents(history.filter((entry) => entry.type === type).reduce((sum, { amount }) => sum + amount, 0));

    const user: User = {
      id: mockedUser.id,
      displayedName: mockedUser.displayedName,
      email: 'mocked.farmer@example.com',
      isActive: true,
      lastLogin: null,
    };
    const account: Account = {
      id: 1,
      userId: mockedUser.id,
      balance,
      currency: 'ROL',
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    const statistics: Statistics = {
      currentBalance: balance,
      totalIncome: sumOf('income'),
      totalExpenses: sumOf('expense'),
      transactionCount: history.length,
    };

    // The page also checks the session, and the mocked token would be rejected by the server
    await this.page.route('**/api/v1/authorization', (route) => fulfillWithData(route, user));
    await this.page.route(urlOf('account'), (route) => fulfillWithData(route, { account }));
    await this.page.route(urlOf('stats'), (route) => fulfillWithData(route, { statistics }));
    await this.page.route(urlOf('transactions'), (route) => {
      if (route.request().method() === 'POST') {
        const { amount } = transactionSchema.pick({ amount: true }).parse(route.request().postDataJSON());
        this.submittedAmounts.push(amount);
        return fulfillWithData(route, {});
      }

      const params = new URL(route.request().url()).searchParams;
      const offset = Number(params.get('offset') ?? 0);
      const limit = Number(params.get('limit') ?? 50);
      const newestFirst = history.toReversed();
      return fulfillWithData(route, {
        transactions: newestFirst.slice(offset, offset + limit),
        total: history.length,
      });
    });
  }

  /** Makes one endpoint answer with HTTP 500. Call it after `serveHistory`, because the last route wins. */
  async fail(endpoint: FinancialEndpoint): Promise<void> {
    await this.page.route(urlOf(endpoint), (route) =>
      route.fulfill({ status: 500, json: { success: false, error: 'Internal server error' } }),
    );
  }
}

function urlOf(endpoint: FinancialEndpoint): RegExp {
  return new RegExp(`/api/v1/financial/${endpoint}(\\?|$)`);
}

function fulfillWithData(route: Route, data: unknown): Promise<void> {
  return route.fulfill({ json: { success: true, data } });
}
