# Test cases

Test cases automated so far against Rolnopol **v1.126.0**: 22 in total, 12 at API level (Playwright project `api`) and 10 in the browser (project `chromium`). Scenarios still to come are listed in the [project status](../README.md#project-status).

Expected results come from the app's documentation (`/docs.html`). Every test title in the code starts with the ID used here, so any case can be run on its own:

```bash
npx playwright test -g "MKT-04"
```

## Overview

| ID      | Level    | Title                                                                          | Area               | Expected outcome |
| ------- | -------- | ------------------------------------------------------------------------------ | ------------------ | ---------------- |
| HC-01   | API      | app under test is up and reports the pinned version                            | Healthcheck        | Pass             |
| AUTH-01 | UI       | registered user logs in and lands on their profile                             | Login and session  | Pass             |
| AUTH-02 | UI       | wrong password is rejected                                                     | Login and session  | Pass             |
| AUTH-03 | UI       | unregistered email gets the same error as a wrong password                     | Login and session  | Pass             |
| AUTH-04 | UI       | malformed email is rejected by the form                                        | Login and session  | Pass             |
| AUTH-05 | UI       | profile requires a login                                                       | Login and session  | Pass             |
| AUTH-06 | UI       | logout ends the session                                                        | Login and session  | Pass             |
| FARM-01 | UI       | new user sets up a farm and sees it in the overview                            | Farm setup         | Pass             |
| FARM-02 | UI       | overview lists all resources and sums them up                                  | Farm setup         | Pass             |
| SALE-01 | UI + API | seller offers a field and another user buys it                                 | Marketplace sale   | Pass             |
| SALE-02 | UI + API | buyer without enough money sees why the purchase failed                        | Marketplace sale   | Pass             |
| MKT-01  | API      | buyer with 0 ROL cannot buy an offer for 100 ROL                               | No overdraft       | Pass             |
| MKT-02  | API      | buyer with 99.99 ROL cannot buy an offer for 100 ROL                           | No overdraft       | Pass             |
| MKT-03  | API      | buyer with exactly the offer price can buy it                                  | No overdraft       | Pass             |
| MKT-04  | API      | seller cannot buy their own offer                                              | Offer availability | Pass             |
| MKT-05  | API      | a sold offer cannot be bought again                                            | Offer availability | Pass             |
| MKT-06  | API      | a cancelled offer cannot be bought                                             | Offer availability | Pass             |
| MKT-07  | API      | the same item cannot be offered twice                                          | Offer availability | Pass             |
| MKT-08  | API      | a user cannot offer someone else's item                                        | Offer availability | Pass             |
| MKT-09  | API      | animal placed on a field cannot change owner through the marketplace           | Assigned assets    | Pass             |
| MKT-10  | API      | field with animals on it cannot change owner through the marketplace           | Assigned assets    | Pass             |
| MKT-11  | API      | field with a staff member assigned cannot change owner through the marketplace | Assigned assets    | Known bug        |

**Known bug** means the app breaks the documented rule. The test still asserts the documented behavior and is marked `test.fail()`, so the run stays green until the app is fixed, and then the test reports that the marker should be removed. Bugs are described in [Known bugs](known-bugs.md).

## Healthcheck

Source: [`tests/api/healthcheck.api.spec.ts`](../tests/api/healthcheck.api.spec.ts) · Tag: `@smoke`

### HC-01: app under test is up and reports the pinned version

- **Steps:** Send `GET /healthcheck`.
- **Expected:** The call succeeds, the status is `healthy` and the version is `1.126.0`.

## Login and session (scenario 1)

Source: [`tests/ui/login.ui.spec.ts`](../tests/ui/login.ui.spec.ts) · Tag: `@auth` · Documentation: "Registration & Login"

Registered users are created through the API. "No session" below means that the browser stays on the login page and has no `rolnopolToken` cookie.

### AUTH-01: registered user logs in and lands on their profile

Also tagged `@smoke`.

- **Steps:** Log in through the form with a valid email and password.
- **Expected:**
  - The browser is redirected to `/profile.html`.
  - The profile shows the user's display name and email, and the header welcomes them by name.
  - The `rolnopolToken` cookie is set.

### AUTH-02, AUTH-03, AUTH-04: rejected logins

| ID      | Input                             | Expected error                       |
| ------- | --------------------------------- | ------------------------------------ |
| AUTH-02 | Registered email, wrong password  | "Invalid credentials"                |
| AUTH-03 | Email that is not registered      | "Invalid credentials"                |
| AUTH-04 | Text that is not an email address | "Please enter a valid email address" |

- **Steps:** Submit the login form with the given input.
- **Expected:** The error is shown and there is no session. AUTH-02 and AUTH-03 get the same error, so the form does not reveal which emails are registered.

### AUTH-05: profile requires a login

- **Steps:** Open `/profile.html` without logging in.
- **Expected:** The browser is redirected to the login page.

### AUTH-06: logout ends the session

- **Preconditions:** The user is logged in with an API session.
- **Steps:** Click logout in the header, then open the profile again.
- **Expected:**
  - The `rolnopolToken` cookie is gone.
  - The API rejects the old token with HTTP 403.
  - The profile redirects to the login page.

## Farm setup (scenario 2)

Source: [`tests/ui/farm-setup.ui.spec.ts`](../tests/ui/farm-setup.ui.spec.ts) · Tag: `@farm` · Documentation: "Register and Set Up Farm"

Each test starts with a new user, logged in with an API session and without any resources.

### FARM-01: new user sets up a farm and sees it in the overview

- **Steps:**
  1. Add a field, a staff member and animals placed on that field.
  2. On the "Assign" tab, assign the staff member to the field.
  3. Open the farm overview again.
- **Expected:**
  - Each resource appears in its list as soon as it is added.
  - In the overview, the field shows its animals and staff member, and both of them show the field.

### FARM-02: overview lists all resources and sums them up

- **Preconditions:** Created through the API: two fields (10.5 ha and 4 ha), one staff member, 5 cows and 7 goats.
- **Steps:** Open the farm overview.
- **Expected:** All resources are listed. The totals show 2 fields, 1 staff member, 12 animals and 14.5 ha.

## Marketplace sale (scenario 3)

Source: [`tests/ui/marketplace-sale.ui.spec.ts`](../tests/ui/marketplace-sale.ui.spec.ts) · Tag: `@marketplace` · Documentation: "Sell a Field on the Marketplace", "Attempt to Buy with Insufficient Funds"

Hybrid tests: users, money and fields are created through the API, and the trade happens in the browser. Each user has a separate browser session.

### SALE-01: seller offers a field and another user buys it

- **Preconditions:** The seller owns a field with nothing assigned to it. The buyer has 500 ROL.
- **Steps:**
  1. The seller offers the field for 120 ROL.
  2. The buyer filters the offers by the field's name, buys the field and confirms the purchase.
- **Expected:**
  - The offer shows the price and the seller's name.
  - After the purchase, the buyer sees a confirmation and a balance of 380 ROL, and the offer disappears from the list.
  - The seller sees a balance of 120 ROL and the offer marked as sold.
  - The transaction history shows -120 ROL for the buyer and +120 ROL for the seller.
  - The API confirms the new owner of the field and both balances.

### SALE-02: buyer without enough money sees why the purchase failed

The same rule as MKT-01, checked from the user's side.

- **Preconditions:** The buyer has 50 ROL. A field is offered for 120 ROL.
- **Steps:** The buyer tries to buy the field and confirms the purchase.
- **Expected:** An "insufficient funds" error is shown. The buyer still has 50 ROL, and the offer stays on the list and `active`.

## Marketplace rules (scenario 4)

Source: [`tests/api/marketplace-rules.api.spec.ts`](../tests/api/marketplace-rules.api.spec.ts) · Tag: `@marketplace` · Documentation: "Asset–Finance–Marketplace Flow"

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
