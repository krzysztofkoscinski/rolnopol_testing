# Known bugs

Places where Rolnopol **v1.126.0** deviates from its own documentation (`/docs.html`) or API specification (`/schema/openapi.v1.json`). Only bugs reproduced on a running app are listed.

## Overview

| ID     | Title                                                      | Area        | Severity | Covered by                                                                                  |
| ------ | ---------------------------------------------------------- | ----------- | -------- | ------------------------------------------------------------------------------------------- |
| BUG-01 | A field with assigned staff can be sold                    | Marketplace | High     | [MKT-11](test-cases.md#mkt-09-mkt-10-mkt-11-assigned-asset-cannot-change-owner)             |
| BUG-02 | The user profile has no account creation date              | Profile     | Medium   | –                                                                                           |
| BUG-03 | Transfer errors name the wrong problem                     | Finance     | Low      | –                                                                                           |
| BUG-04 | Creating an offer puts the status code in `message`        | Marketplace | Low      | –                                                                                           |
| BUG-05 | The documented logout address does not exist               | Login       | Low      | –                                                                                           |
| BUG-06 | An amount typed with a decimal comma can lose its decimals | Finance     | High     | [FIN-07](test-cases.md#fin-07-fin-08-amount-typed-with-a-decimal-separator-is-sent-in-full) |
| BUG-07 | Animals are listed twice in the farm overview              | Farm        | Medium   | [FARM-03](test-cases.md#farm-03-overview-lists-each-animal-group-once)                      |

Severity: **High** breaks a business rule or saves wrong data, **Medium** loses or distorts information the user should see, **Low** is misleading but has no effect on data.

## BUG-01: A field with assigned staff can be sold

- **Steps:**
  1. As the seller, create a field and a staff member, and assign the staff member to the field (`POST /fields/assign`).
  2. Offer the field (`POST /marketplace/offers`).
  3. As another user with enough money, buy the offer (`POST /marketplace/buy`).
- **Expected:** The offer is `unavailable` and cannot be bought. The documentation says: "Assigned/in-use assets cannot be sold or bought; their offers are marked 'unavailable'."
- **Actual:** The offer is `active`, the purchase succeeds and the field changes owner.

## BUG-02: The user profile has no account creation date

- **Steps:** Log in and call `GET /users/profile`, or open `/profile.html`.
- **Expected:** The profile contains `createdAt`, which the `User` schema in the API specification marks as required. The page shows it under "Account Created".
- **Actual:** The response has no `createdAt`. The page's script shows "N/A" when the field is missing.

## BUG-03: Transfer errors name the wrong problem

- **Steps:** Call `POST /financial/transfer` with a valid recipient and description, and the amount `0` or `-5`.
- **Expected:** HTTP 400 with an error saying the amount is too low. The specification sets the minimum to 0.01.
- **Actual:** HTTP 400, but with a misleading error:

| Amount | Error                                                    |
| ------ | -------------------------------------------------------- |
| 0      | "Missing required fields: toUserId, amount, description" |
| -5     | "Amount can have maximum 2 decimal places"               |

## BUG-04: Creating an offer puts the status code in `message`

- **Steps:** Create a valid offer with `POST /marketplace/offers`.
- **Expected:** HTTP 201, which the specification describes as "Offer created successfully".
- **Actual:** HTTP 200, with the number `201` in the top-level `message` field of the body.

## BUG-05: The documented logout address does not exist

- **Steps:** Log in and call `POST /api/logout` with the token.
- **Expected:** The session ends. This is the address given in `/docs.html`, section "Registration & Login".
- **Actual:** HTTP 404. Logout works at `POST /api/v1/logout`.

## BUG-06: An amount typed with a decimal comma can lose its decimals

The amount field of the "Add New Transaction" form on `/financial.html` accepts both a comma and a dot. Its own hint uses the comma ("between 0,01 and 9 999 ROL").

- **Steps:** Choose "Income", fill in the form and type the amount with a comma. Submit it in one of the ways listed below.
- **Expected:** The comma and the dot give the same result: the typed amount is saved, or rejected if it is over the limit.
- **Actual:** The part after the comma is ignored. For 10,55 and 9999,99 the form saves the wrong amount and reports success:

| Amount  | Submitted with                      | With a comma                                        | With a dot                                 |
| ------- | ----------------------------------- | --------------------------------------------------- | ------------------------------------------ |
| 10.55   | Enter, with the cursor in the field | Saved as 10 ROL                                     | Saved as 10.55 ROL                         |
| 0.50    | Enter, with the cursor in the field | Rejected: "Please enter an amount"                  | Saved as 0.50 ROL                          |
| 9999.99 | Button or Enter                     | Saved as 9999 ROL, although the field shows 9999,99 | Rejected: "Amount cannot exceed 9 999 ROL" |

- **Works correctly:** An amount within the limit, such as 10,55, is saved in full when the user leaves the field before submitting.
- **Likely cause:** The page's script reads the amount with `parseFloat`, which stops at a comma. The comma is replaced only when the user leaves the field, and only for amounts within the limit.

## BUG-07: Animals are listed twice in the farm overview

- **Steps:**
  1. Add a group of animals without placing it on a field.
  2. Open `/staff-fields-main.html`, or reload it.
- **Expected:** The group is listed once. `GET /animals` returns it once, and the documented farm setup scenario ends with reviewing the overview "to confirm all resources are listed".
- **Actual:** The group is listed twice. The totals in the header are correct.
- **Animals placed on a field:** Usually listed once. They are duplicated only when the first of two parallel `GET /animals/types` requests is answered last (reproduced by delaying it).
- **Likely cause:** On load, the page draws the list twice at almost the same time. Each run clears the list, waits for the animal types and then adds its items, so both sets stay.

## Other observations

Behavior that looks wrong but that the documentation does not cover, so it is not counted as a bug.

### OBS-01: Farm pages open without a login

- **Steps:** Without logging in, open `/staff-fields-main.html` or `/staff-fields-assign.html`.
- **Observed:** The page opens and looks like an empty farm ("No fields found."), with the "Add" buttons available. `/profile.html`, `/financial.html` and `/marketplace.html` redirect to the login page instead.
- **Impact:** No data is exposed, because the API answers with HTTP 401. A user whose session has ended may think that their farm data is gone.

### OBS-02: Buyers see an item number instead of the field's name

- **Steps:** Open another user's field offer on `/marketplace.html` and click "Buy Now". After the purchase, open "Transaction History".
- **Observed:** The offer's title, the purchase confirmation and the history entry say, for example, "field #56". The offer card shows the real name only in its details.
- **Impact:** The buyer confirms the purchase without seeing the name of the field.

### OBS-03: The balance shows 0.00 ROL when it cannot be loaded

- **Steps:** Open `/financial.html` while `GET /financial/account` answers with HTTP 500 (reproduced with a mocked response).
- **Observed:** An error notification appears, but the balance still shows "0.00 ROL".
- **Impact:** Once the notification is gone, the user may think that they have no money.

### OBS-04: The top-up limit works only in the form

- **Steps:** Top up 10,000 ROL, first in the form on `/financial.html`, then with `POST /financial/transactions`.
- **Observed:** The form rejects the amount with "Amount cannot exceed 9 999 ROL". The API accepts it with HTTP 201.
- **Impact:** The limit can be bypassed by calling the API directly.

### OBS-05: Some pages do not fit on a phone screen

- **Steps:** Open the pages below in a window 390 px wide, the width of a typical phone.
- **Observed:**

| Page                | Problem                                                                                                                                              |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/financial.html`   | The balance and overview cards are wider than the screen (520 px), so the page scrolls sideways.                                                     |
| `/docs.html`        | The table of contents takes up most of the screen, and the text next to it is squeezed and cut off. The page is also too wide for a tablet (768 px). |
| `/marketplace.html` | The "Transaction History" tab sticks out by 15 px, and the marker on an offer card covers the currency.                                              |

- **Fits on the screen:** The home, login, registration and profile pages, and the "Main" and "Assign" farm pages.
- **Impact:** On a phone, users have to scroll sideways to read their finances or the documentation.

### OBS-06: Accessibility problems on several pages

- **Steps:** Run the Lighthouse accessibility audit in desktop mode (for example, in Chrome DevTools) on the pages below. Log in first for the farm, finance and marketplace pages.
- **Observed:**

| Page                        | Score | Main problems                                                                                                                                      |
| --------------------------- | ----- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/marketplace.html`         | 88    | Two select lists have no name (the offer filter and the page size). Low contrast on the offer cards, including the price and the "Buy Now" button. |
| `/docs.html`                | 91    | Low contrast in the demo accounts section. Skipped heading levels.                                                                                 |
| `/financial.html`           | 93    | The category list in the "Add New Transaction" form has no name.                                                                                   |
| `/staff-fields-main.html`   | 93    | Low contrast of page numbers and "Unassigned" labels.                                                                                              |
| `/staff-fields-assign.html` | 93    | Low contrast in the staff summary.                                                                                                                 |

- **On all audited pages after login:** The accessible name of the "Welcome, …" link in the header differs from its visible text, so voice control users cannot select it by what they see.
- **No problems that lower the score:** The home, login, registration and profile pages score 100.
- **Impact:** A screen reader cannot tell the user what the unnamed lists are for. Text with low contrast is hard to read for people with impaired vision.
- **Limits of this check:** It was a single automated audit. It does not cover keyboard use or a real screen reader.

## Adding a bug

1. Reproduce it on the pinned app version with a fresh test account.
2. Add a row to the overview and a section with the next free ID, steps, expected and actual results. Name the source of the expected result.
3. If a test covers it, assert the documented behavior, mark the test with `test.fail()` and start the description with the bug ID.

If the documentation does not say what should happen, add the finding to [Other observations](#other-observations) with the next free `OBS` ID.
