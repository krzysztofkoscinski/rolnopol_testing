import { expect, test, type TestUser } from '@fixtures/api.fixture';
import type { ItemType } from '@api/schemas/marketplace.schema';
import { balanceOf, fieldIdsOf, offerFieldForSale, statusOfOffer } from '@steps/marketplace.steps';
import { buildAnimal, buildField, buildStaff } from '@test-data/factories/farm.factory';

/**
 * Scenario 4: marketplace business rules, as documented in /docs.html
 * ("Asset–Finance–Marketplace Flow"). Every test creates its own seller and buyer.
 */

/**
 * Seller tries to offer an item and buyer tries to buy it. The docs allow the app
 * to block this at either step; the result says how far the sale got.
 */
async function attemptSale(seller: TestUser, buyer: TestUser, itemType: ItemType, itemId: number) {
  const offer = await seller.api.marketplace.createOffer({ itemType, itemId, price: 10 });
  if (!offer.ok) {
    return { offerStatus: 'rejected', purchased: false };
  }
  const { id, status } = offer.data().offer;
  const purchase = await buyer.api.marketplace.buy(id);
  return { offerStatus: status, purchased: purchase.ok };
}

test.describe('Marketplace rules', { tag: '@marketplace' }, () => {
  test.describe('No overdraft', () => {
    const rejectedPurchases = [
      { id: 'MKT-01', balance: 0, price: 100 },
      { id: 'MKT-02', balance: 99.99, price: 100 },
    ];

    for (const { id, balance, price } of rejectedPurchases) {
      test(`${id}: buyer with ${balance} ROL cannot buy an offer for ${price} ROL`, async ({ createUser }) => {
        const seller = await createUser();
        const buyer = await createUser({ balance });
        const { field, offer } = await offerFieldForSale(seller, price);

        const purchase = await buyer.api.marketplace.buy(offer.id);

        expect(purchase.status).toBe(400);
        expect(purchase.error()).toMatch(/insufficient funds/i);
        expect(await balanceOf(buyer)).toBe(balance);
        expect(await balanceOf(seller)).toBe(0);
        expect(await statusOfOffer(seller, offer.id)).toBe('active');
        expect(await fieldIdsOf(seller)).toContain(field.id);
      });
    }

    test('MKT-03: buyer with exactly the offer price can buy it', async ({ createUser }) => {
      const price = 100;
      const seller = await createUser();
      const buyer = await createUser({ balance: price });
      const { field, offer } = await offerFieldForSale(seller, price);

      const purchase = (await buyer.api.marketplace.buy(offer.id)).data();

      expect(purchase.transaction).toMatchObject({ offerId: offer.id, buyerId: buyer.id, sellerId: seller.id, price });
      expect(await balanceOf(buyer)).toBe(0);
      expect(await balanceOf(seller)).toBe(price);
      expect(await statusOfOffer(seller, offer.id)).toBe('sold');
      expect(await fieldIdsOf(buyer)).toContain(field.id);
      expect(await fieldIdsOf(seller)).not.toContain(field.id);
    });
  });

  test.describe('Offer availability', () => {
    test('MKT-04: seller cannot buy their own offer', async ({ createUser }) => {
      const seller = await createUser({ balance: 500 });
      const { offer } = await offerFieldForSale(seller, 50);

      const purchase = await seller.api.marketplace.buy(offer.id);

      expect(purchase.status).toBe(400);
      expect(purchase.error()).toMatch(/own offer/i);
      expect(await statusOfOffer(seller, offer.id)).toBe('active');
    });

    test('MKT-05: a sold offer cannot be bought again', async ({ createUser }) => {
      const seller = await createUser();
      const firstBuyer = await createUser({ balance: 500 });
      const secondBuyer = await createUser({ balance: 500 });
      const { offer } = await offerFieldForSale(seller, 50);
      (await firstBuyer.api.marketplace.buy(offer.id)).data();

      const secondPurchase = await secondBuyer.api.marketplace.buy(offer.id);

      expect(secondPurchase.status).toBe(404);
      expect(secondPurchase.error()).toMatch(/not available/i);
      expect(await balanceOf(secondBuyer)).toBe(500);
    });

    test('MKT-06: a cancelled offer cannot be bought', async ({ createUser }) => {
      const seller = await createUser();
      const buyer = await createUser({ balance: 500 });
      const { field, offer } = await offerFieldForSale(seller, 50);
      (await seller.api.marketplace.cancelOffer(offer.id)).data();

      const purchase = await buyer.api.marketplace.buy(offer.id);

      expect(purchase.status).toBe(404);
      expect(await statusOfOffer(seller, offer.id)).toBe('cancelled');
      expect(await fieldIdsOf(seller)).toContain(field.id);
    });

    test('MKT-07: the same item cannot be offered twice', async ({ createUser }) => {
      const seller = await createUser();
      const { field } = await offerFieldForSale(seller, 50);

      const duplicate = await seller.api.marketplace.createOffer({ itemType: 'field', itemId: field.id, price: 60 });

      expect(duplicate.status).toBe(400);
      expect(duplicate.error()).toMatch(/already offered/i);
    });

    test("MKT-08: a user cannot offer someone else's item", async ({ createUser }) => {
      const owner = await createUser();
      const stranger = await createUser();
      const field = (await owner.api.farm.createField(buildField())).data();

      const offer = await stranger.api.marketplace.createOffer({ itemType: 'field', itemId: field.id, price: 10 });

      expect(offer.status).toBe(404);
      expect(offer.error()).toMatch(/not owned/i);
    });
  });

  // Either purchase may win, so these tests check the overall outcome, not which request succeeds
  test.describe('Simultaneous purchases', () => {
    test('MKT-12: money for one offer buys only one of two offers', async ({ createUser }) => {
      const price = 100;
      const sellers = await Promise.all([createUser(), createUser()]);
      const buyer = await createUser({ balance: price });
      const offers = await Promise.all(sellers.map((seller) => offerFieldForSale(seller, price)));

      const purchases = await Promise.all(offers.map(({ offer }) => buyer.api.marketplace.buy(offer.id)));

      expect(purchases.map(({ status }) => status).sort()).toEqual([200, 400]);
      expect(await balanceOf(buyer)).toBe(0);
      expect(await fieldIdsOf(buyer)).toHaveLength(1);
      expect((await Promise.all(sellers.map(balanceOf))).sort()).toEqual([0, price]);
    });

    test('MKT-13: one offer is sold to only one of two buyers', async ({ createUser }) => {
      const price = 100;
      const seller = await createUser();
      const buyers = await Promise.all([createUser({ balance: price }), createUser({ balance: price })]);
      const { field, offer } = await offerFieldForSale(seller, price);

      const purchases = await Promise.all(buyers.map((buyer) => buyer.api.marketplace.buy(offer.id)));

      expect(purchases.map(({ status }) => status).sort()).toEqual([200, 404]);
      expect((await Promise.all(buyers.map(balanceOf))).sort()).toEqual([0, price]);
      expect((await Promise.all(buyers.map(fieldIdsOf))).flat()).toEqual([field.id]);
      expect(await balanceOf(seller)).toBe(price);
    });
  });

  test.describe('Assigned assets cannot be sold', () => {
    interface AssignedAssetCase {
      id: string;
      name: string;
      itemType: ItemType;
      /** Creates an asset that is assigned or in use and returns its id. */
      createAsset: (seller: TestUser) => Promise<number>;
      knownBug?: string;
    }

    const cases: AssignedAssetCase[] = [
      {
        id: 'MKT-09',
        name: 'animal placed on a field',
        itemType: 'animal',
        createAsset: async (seller) => {
          const field = (await seller.api.farm.createField(buildField())).data();
          return (await seller.api.farm.createAnimal(buildAnimal({ fieldId: field.id }))).data().id;
        },
      },
      {
        id: 'MKT-10',
        name: 'field with animals on it',
        itemType: 'field',
        createAsset: async (seller) => {
          const field = (await seller.api.farm.createField(buildField())).data();
          (await seller.api.farm.createAnimal(buildAnimal({ fieldId: field.id }))).data();
          return field.id;
        },
      },
      {
        id: 'MKT-11',
        name: 'field with a staff member assigned',
        itemType: 'field',
        createAsset: async (seller) => {
          const field = (await seller.api.farm.createField(buildField())).data();
          const staff = (await seller.api.farm.createStaff(buildStaff())).data();
          (await seller.api.farm.assignStaffToField(staff.id, field.id)).data();
          return field.id;
        },
        knownBug:
          'BUG-01: a field with assigned staff is offered as "active" and can be bought; ' +
          'the docs say assigned assets cannot be sold (offer should be "unavailable").',
      },
    ];

    for (const { id, name, itemType, createAsset, knownBug } of cases) {
      test(
        `${id}: ${name} cannot change owner through the marketplace`,
        { annotation: knownBug ? [{ type: 'known bug', description: knownBug }] : [] },
        async ({ createUser }) => {
          test.fail(knownBug !== undefined, knownBug);
          const seller = await createUser();
          const buyer = await createUser({ balance: 500 });
          const itemId = await createAsset(seller);

          const sale = await attemptSale(seller, buyer, itemType, itemId);

          expect(sale.offerStatus, 'offer status').not.toBe('active');
          expect(sale.purchased, 'purchase completed').toBe(false);
          expect(await balanceOf(buyer)).toBe(500);
        },
      );
    }
  });
});
