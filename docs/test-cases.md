# Test cases

Test cases automated so far against Rolnopol **v1.126.0**: 12 in total, all at API level (Playwright project `api`). Scenarios still to come are listed in the [project status](../README.md#project-status).

Expected results come from the app's documentation (`/docs.html`, section "Asset–Finance–Marketplace Flow"). Every test title in the code starts with the ID used here, so any case can be run on its own:

```bash
npx playwright test -g "MKT-04"
```

## Overview

| ID     | Title                                                                          | Area               | Expected outcome |
| ------ | ------------------------------------------------------------------------------ | ------------------ | ---------------- |
| HC-01  | app under test is up and reports the pinned version                            | Healthcheck        | Pass             |
| MKT-01 | buyer with 0 ROL cannot buy an offer for 100 ROL                               | No overdraft       | Pass             |
| MKT-02 | buyer with 99.99 ROL cannot buy an offer for 100 ROL                           | No overdraft       | Pass             |
| MKT-03 | buyer with exactly the offer price can buy it                                  | No overdraft       | Pass             |
| MKT-04 | seller cannot buy their own offer                                              | Offer availability | Pass             |
| MKT-05 | a sold offer cannot be bought again                                            | Offer availability | Pass             |
| MKT-06 | a cancelled offer cannot be bought                                             | Offer availability | Pass             |
| MKT-07 | the same item cannot be offered twice                                          | Offer availability | Pass             |
| MKT-08 | a user cannot offer someone else's item                                        | Offer availability | Pass             |
| MKT-09 | animal placed on a field cannot change owner through the marketplace           | Assigned assets    | Pass             |
| MKT-10 | field with animals on it cannot change owner through the marketplace           | Assigned assets    | Pass             |
| MKT-11 | field with a staff member assigned cannot change owner through the marketplace | Assigned assets    | Known bug        |

**Known bug** means the app breaks the documented rule. The test still asserts the documented behavior and is marked `test.fail()`, so the run stays green until the app is fixed, and then the test reports that the marker should be removed. Bugs are described in [Known bugs](known-bugs.md).

## Healthcheck

Source: [`tests/api/healthcheck.api.spec.ts`](../tests/api/healthcheck.api.spec.ts) · Tag: `@smoke`

### HC-01: app under test is up and reports the pinned version

- **Steps:** Send `GET /healthcheck`.
- **Expected:** The call succeeds, the status is `healthy` and the version is `1.126.0`.

## Marketplace rules (scenario 4)

Source: [`tests/api/marketplace-rules.api.spec.ts`](../tests/api/marketplace-rules.api.spec.ts) · Tag: `@marketplace`

Each test registers its own seller and buyer. New users start with 0 ROL; any other balance is added with a test-card top-up. Unless stated otherwise, the item for sale is a newly created field with nothing assigned to it.

### No overdraft

Rule: users cannot spend more than their balance. The cases cover an empty account and both sides of the price boundary.

#### MKT-01, MKT-02: buyer with too little money cannot buy

One parameterized test:

| ID     | Buyer balance | Offer price |
| ------ | ------------- | ----------- |
| MKT-01 | 0 ROL         | 100 ROL     |
| MKT-02 | 99.99 ROL     | 100 ROL     |

- **Steps:** The seller offers a field. The buyer tries to buy it.
- **Expected:**
  - The purchase is rejected with HTTP 400 and an "insufficient funds" error.
  - Both balances are unchanged.
  - The offer stays `active` and the seller still owns the field.

#### MKT-03: buyer with exactly the offer price can buy it

- **Preconditions:** The buyer has 100 ROL.
- **Steps:** The seller offers a field for 100 ROL. The buyer buys it.
- **Expected:**
  - The purchase succeeds, and the transaction holds the right offer, buyer, seller and price.
  - The buyer's balance is 0 ROL and the seller's is 100 ROL.
  - The offer is `sold`.
  - The buyer owns the field and the seller no longer does.

### Offer availability

#### MKT-04: seller cannot buy their own offer

- **Preconditions:** The seller has 500 ROL.
- **Steps:** The seller offers a field for 50 ROL, then tries to buy it.
- **Expected:** HTTP 400 with an "own offer" error. The offer stays `active`.

#### MKT-05: a sold offer cannot be bought again

- **Preconditions:** Two buyers have 500 ROL each.
- **Steps:** The seller offers a field for 50 ROL. The first buyer buys it, then the second buyer tries to buy the same offer.
- **Expected:** The second purchase returns HTTP 404 with a "not available" error. The second buyer still has 500 ROL.

#### MKT-06: a cancelled offer cannot be bought

- **Preconditions:** The buyer has 500 ROL.
- **Steps:** The seller offers a field for 50 ROL and cancels the offer. The buyer tries to buy it.
- **Expected:** HTTP 404. The offer is `cancelled` and the seller still owns the field.

#### MKT-07: the same item cannot be offered twice

- **Steps:** The seller offers a field for 50 ROL, then offers the same field again for 60 ROL.
- **Expected:** The second offer is rejected with HTTP 400 and an "already offered" error.

#### MKT-08: a user cannot offer someone else's item

- **Steps:** One user creates a field. Another user tries to offer it for 10 ROL.
- **Expected:** HTTP 404 with a "not owned" error.

### Assigned assets cannot be sold

Rule: assets that are assigned or in use cannot be sold or bought.

#### MKT-09, MKT-10, MKT-11: assigned asset cannot change owner

One parameterized test:

| ID     | Item for sale | Assignment                            | Outcome in v1.126.0 |
| ------ | ------------- | ------------------------------------- | ------------------- |
| MKT-09 | Animal        | The animal is placed on a field       | Sale blocked        |
| MKT-10 | Field         | The field has animals on it           | Sale blocked        |
| MKT-11 | Field         | The field has a staff member assigned | **Known bug**       |

- **Preconditions:** The buyer has 500 ROL.
- **Steps:** The seller offers the assigned item for 10 ROL. If the offer is created, the buyer tries to buy it.
- **Expected:**
  - The offer is either rejected or created with a status other than `active`.
  - No purchase goes through.
  - The buyer still has 500 ROL.

The documentation says such an offer is created as `unavailable`, while the app rejects it for MKT-09 and MKT-10. The test accepts both, because either way the asset cannot be sold.

**Known bug (MKT-11):** a field with assigned staff is offered as `active` and can be bought. See [BUG-01](known-bugs.md#bug-01-a-field-with-assigned-staff-can-be-sold).
