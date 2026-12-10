import type { APIRequestContext } from '@playwright/test';
import { AuthClient } from './clients/auth.client';
import { FarmClient } from './clients/farm.client';
import { FinancialClient } from './clients/financial.client';
import { MarketplaceClient } from './clients/marketplace.client';

/** Entry point to the Rolnopol REST API, acting as one user (or anonymously, without a token). */
export class RolnopolApi {
  readonly auth: AuthClient;
  readonly farm: FarmClient;
  readonly financial: FinancialClient;
  readonly marketplace: MarketplaceClient;

  constructor(request: APIRequestContext, token?: string) {
    this.auth = new AuthClient(request, token);
    this.farm = new FarmClient(request, token);
    this.financial = new FinancialClient(request, token);
    this.marketplace = new MarketplaceClient(request, token);
  }
}
