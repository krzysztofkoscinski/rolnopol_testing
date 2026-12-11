import type { TestUser } from '@fixtures/api.fixture';
import { buildField } from '@test-data/factories/farm.factory';

/** API steps shared by the marketplace tests. They combine calls and read state; assertions stay in the tests. */

export async function balanceOf(user: TestUser): Promise<number> {
  return (await user.api.financial.getAccount()).data().account.balance;
}

export async function fieldIdsOf(user: TestUser): Promise<number[]> {
  return (await user.api.farm.listFields()).data().map((field) => field.id);
}

/** Creates a field with nothing assigned to it and offers it on the marketplace. */
export async function offerFieldForSale(seller: TestUser, price: number) {
  const field = (await seller.api.farm.createField(buildField())).data();
  const { offer } = (await seller.api.marketplace.createOffer({ itemType: 'field', itemId: field.id, price })).data();
  return { field, offer };
}

export async function statusOfOffer(seller: TestUser, offerId: number) {
  const { offers } = (await seller.api.marketplace.listMyOffers()).data();
  return offers.find((offer) => offer.id === offerId)?.status;
}
