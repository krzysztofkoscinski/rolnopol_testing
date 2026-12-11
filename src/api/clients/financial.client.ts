import { type PaymentCard, testCards } from '@test-data/cards';
import { BaseApiClient } from '../base-api-client';
import {
  accountResponseSchema,
  statisticsResponseSchema,
  transactionListResponseSchema,
  transactionResponseSchema,
} from '../schemas/financial.schema';

export class FinancialClient extends BaseApiClient {
  getAccount() {
    return this.send('GET', 'financial/account', accountResponseSchema);
  }

  getStatistics() {
    return this.send('GET', 'financial/stats', statisticsResponseSchema);
  }

  listTransactions() {
    return this.send('GET', 'financial/transactions', transactionListResponseSchema);
  }

  /** Adds money to the account: an `income` transaction paid with a test card. */
  topUp(amount: number, card: PaymentCard = testCards.visa, description = 'Account top-up') {
    return this.send('POST', 'financial/transactions', transactionResponseSchema, {
      type: 'income',
      amount,
      description,
      ...card,
    });
  }
}
