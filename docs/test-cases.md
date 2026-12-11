# Test cases

Test cases automated against Rolnopol **v1.126.0**: 34 in total, 15 at API level (Playwright project `api`) and 19 in the browser (project `chromium`). The [README](../README.md#what-is-tested) gives an overview of the scenarios.

Expected results come from the app's documentation (`/docs.html`). Every test title in the code starts with the ID used here, so any case can be run on its own:

```bash
npx playwright test -g "MKT-04"
```

The cases form two suites:

- **Smoke** (`npm run test:smoke`): one case for each key function: HC-01, AUTH-01, FARM-01, SALE-01 and FIN-01. They carry the `@smoke` tag.
- **Regression** (`npm run test:regression`): all cases.

## Overview

| ID      | Level          | Title                                                                          | Area                | Expected outcome |
| ------- | -------------- | ------------------------------------------------------------------------------ | ------------------- | ---------------- |
| HC-01   | API            | app under test is up and reports the pinned version                            | Healthcheck         | Pass             |
| AUTH-01 | UI             | registered user logs in and lands on their profile                             | Login and session   | Pass             |
| AUTH-02 | UI             | wrong password is rejected                                                     | Login and session   | Pass             |
| AUTH-03 | UI             | unregistered email gets the same error as a wrong password                     | Login and session   | Pass             |
| AUTH-04 | UI             | malformed email is rejected by the form                                        | Login and session   | Pass             |
| AUTH-05 | UI             | profile requires a login                                                       | Login and session   | Pass             |
| AUTH-06 | UI             | logout ends the session                                                        | Login and session   | Pass             |
| FARM-01 | UI             | new user sets up a farm and sees it in the overview                            | Farm setup          | Pass             |
| FARM-02 | UI             | overview lists all resources and sums them up                                  | Farm setup          | Pass             |
| FARM-03 | UI             | overview lists each animal group once                                          | Farm setup          | Known bug        |
| FARM-04 | UI             | existing user changes the area of a field and sees it in the overview          | Returning farmer    | Pass             |
| SALE-01 | UI + API       | seller offers a field and another user buys it                                 | Marketplace sale    | Pass             |
| SALE-02 | UI + API       | buyer without enough money sees why the purchase failed                        | Marketplace sale    | Pass             |
| FIN-01  | API            | account, statistics and history agree after a top-up                           | Finance contract    | Pass             |
| FIN-02  | UI, mocked API | balance, statistics and history are shown                                      | Balance and history | Pass             |
| FIN-03  | UI, mocked API | new account shows a zero balance and an empty history                          | Balance and history | Pass             |
| FIN-04  | UI, mocked API | long history is split into pages                                               | Balance and history | Pass             |
| FIN-05  | UI, mocked API | history error is reported and leaves the balance visible                       | Balance and history | Pass             |
| FIN-06  | UI, mocked API | account error is reported and leaves the history visible                       | Balance and history | Pass             |
| FIN-07  | UI, mocked API | amount typed with a decimal comma is sent in full                              | Balance and history | Known bug        |
| FIN-08  | UI, mocked API | amount typed with a decimal dot is sent in full                                | Balance and history | Pass             |
| MKT-01  | API            | buyer with 0 ROL cannot buy an offer for 100 ROL                               | No overdraft        | Pass             |
| MKT-02  | API            | buyer with 99.99 ROL cannot buy an offer for 100 ROL                           | No overdraft        | Pass             |
| MKT-03  | API            | buyer with exactly the offer price can buy it                                  | No overdraft        | Pass             |
| MKT-04  | API            | seller cannot buy their own offer                                              | Offer availability  | Pass             |
| MKT-05  | API            | a sold offer cannot be bought again                                            | Offer availability  | Pass             |
| MKT-06  | API            | a cancelled offer cannot be bought                                             | Offer availability  | Pass             |
| MKT-07  | API            | the same item cannot be offered twice                                          | Offer availability  | Pass             |
| MKT-08  | API            | a user cannot offer someone else's item                                        | Offer availability  | Pass             |
| MKT-09  | API            | animal placed on a field cannot change owner through the marketplace           | Assigned assets     | Pass             |
| MKT-10  | API            | field with animals on it cannot change owner through the marketplace           | Assigned assets     | Pass             |
| MKT-11  | API            | field with a staff member assigned cannot change owner through the marketplace | Assigned assets     | Known bug        |
| MKT-12  | API            | money for one offer buys only one of two offers                                | Simultaneous buying | Pass             |
| MKT-13  | API            | one offer is sold to only one of two buyers                                    | Simultaneous buying | Pass             |

**Known bug** means the app breaks the documented rule. The test still asserts the documented behavior and is marked `test.fail()`, so the run stays green until the app is fixed, and then the test reports that the marker should be removed. Bugs are described in [Known bugs](known-bugs.md).

## Healthcheck

Source: [`tests/api/healthcheck.api.spec.ts`](../tests/api/healthcheck.api.spec.ts)

### HC-01: app under test is up and reports the pinned version

- **Steps:** Send `GET /healthcheck`.
- **Expected:** The call succeeds, the status is `healthy` and the version is `1.126.0`.

## Login and session (scenario 1)

Source: [`tests/ui/login.ui.spec.ts`](../tests/ui/login.ui.spec.ts) · Tag: `@auth` · Documentation: "Registration & Login"

Registered users are created through the API. "No session" below means that the browser stays on the login page and has no `rolnopolToken` cookie.

### AUTH-01: registered user logs in and lands on their profile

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

### FARM-03: overview lists each animal group once

- **Preconditions:** One group of animals, not placed on any field, created through the API.
- **Steps:** Open the farm overview.
- **Expected:** The group is listed once.

**Known bug:** the group is listed twice. See [BUG-07](known-bugs.md#bug-07-animals-are-listed-twice-in-the-farm-overview).

## Returning farmer (scenario 6)

Source: [`tests/ui/returning-farmer.ui.spec.ts`](../tests/ui/returning-farmer.ui.spec.ts) · Tag: `@farm` · Documentation: "Resource & Farm Management", "Demo Accounts"

### FARM-04: existing user changes the area of a field and sees it in the overview

The only test that uses an existing account (`demo@example.com`), because new users never have a list long enough to be split into pages. The original values are restored after the test, even if it fails.

- **Preconditions:** The account's fields are read through the API. The last one is not on the first page of the list.
- **Steps:**
  1. Log in through the form and find the field by its name in the farm overview.
  2. Change its area by 10 ha.
  3. Open the overview again and find the field.
- **Expected:**
  - Before the change, the list and the total area match the data from the API.
  - The new area is visible right after saving and after the overview is opened again.
  - The total area is 10 ha higher, and the number of fields is the same.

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

## Balance and transaction history (scenario 5)

Source: [`tests/ui/finance.mocked.ui.spec.ts`](../tests/ui/finance.mocked.ui.spec.ts), [`tests/api/finance-contract.api.spec.ts`](../tests/api/finance-contract.api.spec.ts) · Tag: `@finance` · Documentation: "Financial Operations"

FIN-02 to FIN-08 replace the API with mocks, so they check only how the finance page presents what it receives. This makes it possible to test long histories and server errors, which are slow or impossible to get from the real server. The documentation gives no wording or number format for this page, so the tests follow what the app shows.

### FIN-01: account, statistics and history agree after a top-up

Runs against the real API. It checks the contracts that the mocks are built on, so it fails when the mocks are out of date.

- **Preconditions:** A new user tops up 100.50 ROL.
- **Steps:** Get the account, the statistics and the transaction history.
- **Expected:** All three match their contracts and show the same balance, income and single transaction.

### FIN-02: balance, statistics and history are shown

- **Mocked data:** An income of 13,000 ROL followed by an expense of 654.40 ROL.
- **Steps:** Open the finance page.
- **Expected:**
  - The balance is 12 345,60 ROL, and the statistics show the income, expenses, net amount and number of transactions.
  - The history lists the newest transaction first, each with its date, type, category, description, signed amount and balance.

### FIN-03: new account shows a zero balance and an empty history

- **Mocked data:** No transactions.
- **Steps:** Open the finance page.
- **Expected:** The balance is 0,00 ROL, the history says "No transactions found" and there are no page buttons.

### FIN-04: long history is split into pages

- **Mocked data:** 45 transactions.
- **Steps:** Open the finance page and go to the last page with "Next".
- **Expected:** The pages hold 20, 20 and 5 transactions, with no gaps between them. "Previous" is disabled on the first page and "Next" on the last.

### FIN-05, FIN-06: one failing request does not hide the rest

| ID     | Request answered with HTTP 500 | Expected error                | Still visible |
| ------ | ------------------------------ | ----------------------------- | ------------- |
| FIN-05 | Transaction history            | "Failed to load transactions" | Balance       |
| FIN-06 | Account                        | "Failed to load account"      | History       |

- **Steps:** Open the finance page.
- **Expected:** The error is shown, and the data that did load stays visible.

### FIN-07, FIN-08: amount typed with a decimal separator is sent in full

One parameterized test:

| ID     | Typed amount | Outcome in v1.126.0 |
| ------ | ------------ | ------------------- |
| FIN-07 | 10,55        | **Known bug**       |
| FIN-08 | 10.55        | Pass                |

- **Steps:** Fill in the "Add New Transaction" form with an income and press Enter in the amount field.
- **Expected:** The form reports success and sends 10.55 to the API.

**Known bug (FIN-07):** the form sends 10 and still reports success. See [BUG-06](known-bugs.md#bug-06-an-amount-typed-with-a-decimal-comma-can-lose-its-decimals).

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

### Simultaneous purchases

Rule: the balance and availability rules also hold when two purchases are sent at the same moment. Either of them may win, so the tests check the overall outcome, not which one succeeds.

#### MKT-12: money for one offer buys only one of two offers

- **Preconditions:** Two sellers offer a field for 100 ROL each. The buyer has 100 ROL.
- **Steps:** The buyer sends both purchases at the same time.
- **Expected:**
  - One purchase succeeds and the other is rejected with HTTP 400.
  - The buyer has 0 ROL and one field.
  - One seller has 100 ROL and the other 0 ROL.

#### MKT-13: one offer is sold to only one of two buyers

- **Preconditions:** A seller offers a field for 100 ROL. Two buyers have 100 ROL each.
- **Steps:** Both buyers send a purchase of the same offer at the same time.
- **Expected:**
  - One purchase succeeds and the other returns HTTP 404.
  - Only one buyer pays, and only one buyer owns the field.
  - The seller has 100 ROL.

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
