import { MONEY_OPERATION_TIMEOUT } from '@config/timeouts';
import { BaseApiClient } from '../base-api-client';
import {
  cancelOfferResponseSchema,
  type ItemType,
  offerListResponseSchema,
  offerResponseSchema,
  purchaseResponseSchema,
} from '../schemas/marketplace.schema';

export interface NewOffer {
  itemType: ItemType;
  itemId: number;
  price: number;
  description?: string;
}

export class MarketplaceClient extends BaseApiClient {
  createOffer(offer: NewOffer) {
    return this.send('POST', 'marketplace/offers', offerResponseSchema, offer);
  }

  listOffers() {
    return this.send('GET', 'marketplace/offers', offerListResponseSchema);
  }

  listMyOffers() {
    return this.send('GET', 'marketplace/my-offers', offerListResponseSchema);
  }

  buy(offerId: number) {
    return this.send(
      'POST',
      'marketplace/buy',
      purchaseResponseSchema,
      { offerId },
      { timeout: MONEY_OPERATION_TIMEOUT },
    );
  }

  cancelOffer(offerId: number) {
    return this.send('DELETE', `marketplace/offers/${offerId}`, cancelOfferResponseSchema);
  }
}
