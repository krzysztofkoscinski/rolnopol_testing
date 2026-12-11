import { expect, test } from '@fixtures/ui.fixture';
import { balanceOf, fieldIdsOf, offerFieldForSale, statusOfOffer } from '@steps/marketplace.steps';
import { buildField } from '@test-data/factories/farm.factory';

/**
 * Scenario 3: marketplace sale between two users, as documented in /docs.html
 * ("End-to-End Scenarios"). Data is prepared and the final state checked through the API;
 * the trade itself happens in two separate browser sessions.
 */

test.describe('Marketplace sale', { tag: '@marketplace' }, () => {
  test(
    'SALE-01: seller offers a field and another user buys it',
    { tag: '@smoke' },
    async ({ createUser, openMarketplaceAs }) => {
      const price = 120;
      const buyerBalance = 500;
      const seller = await createUser();
      const buyer = await createUser({ balance: buyerBalance });
      const field = (await seller.api.farm.createField(buildField())).data();

      const sellerMarketplace = await openMarketplaceAs(seller);

      await test.step('seller offers the field', async () => {
        await sellerMarketplace.createFieldOffer(field, price);
        await expect(sellerMarketplace.notification).toContainText('Offer created successfully');
      });

      const buyerMarketplace = await openMarketplaceAs(buyer);

      await test.step('buyer finds the offer and buys it', async () => {
        await buyerMarketplace.filterOffers(field.name);
        const offer = buyerMarketplace.offer(field.name);
        await expect(offer).toContainText(`${price} ROL`);
        await expect(offer).toContainText(seller.displayedName);

        await buyerMarketplace.buy(field.name);

        await expect(buyerMarketplace.notification).toContainText('Purchase completed successfully');
        await expect(buyerMarketplace.balance).toHaveText(`${buyerBalance - price} ROL`);
        await expect(offer).toBeHidden();
      });

      await test.step('both users see the trade', async () => {
        await buyerMarketplace.openTransactions();
        await expect(buyerMarketplace.transactions).toContainText([`-${price} ROL`]);

        await sellerMarketplace.goto();
        await expect(sellerMarketplace.balance).toHaveText(`${price} ROL`);
        await sellerMarketplace.openMyOffers();
        await expect(sellerMarketplace.myOffer(field.name)).toContainText('(Sold)');
        await sellerMarketplace.openTransactions();
        await expect(sellerMarketplace.transactions).toContainText([`+${price} ROL`]);
      });

      await test.step('field and money changed hands', async () => {
        expect(await fieldIdsOf(buyer)).toContain(field.id);
        expect(await fieldIdsOf(seller)).not.toContain(field.id);
        expect(await balanceOf(buyer)).toBe(buyerBalance - price);
        expect(await balanceOf(seller)).toBe(price);
      });
    },
  );

  test('SALE-02: buyer without enough money sees why the purchase failed', async ({
    createUser,
    openMarketplaceAs,
  }) => {
    const seller = await createUser();
    const buyer = await createUser({ balance: 50 });
    const { field, offer } = await offerFieldForSale(seller, 120);
    const marketplace = await openMarketplaceAs(buyer);

    await marketplace.filterOffers(field.name);
    await marketplace.buy(field.name);

    await expect(marketplace.notification).toContainText(/insufficient funds/i);
    await expect(marketplace.balance).toHaveText('50 ROL');
    await expect(marketplace.offer(field.name)).toBeVisible();
    expect(await statusOfOffer(seller, offer.id)).toBe('active');
  });
});
