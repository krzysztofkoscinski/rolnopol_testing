# Known bugs

Places where Rolnopol **v1.126.0** deviates from its own documentation (`/docs.html`) or API specification (`/schema/openapi.v1.json`). Only bugs reproduced on a running app are listed.

## Overview

| ID     | Title                                               | Area        | Severity | Covered by                                                                      |
| ------ | --------------------------------------------------- | ----------- | -------- | ------------------------------------------------------------------------------- |
| BUG-01 | A field with assigned staff can be sold             | Marketplace | High     | [MKT-11](test-cases.md#mkt-09-mkt-10-mkt-11-assigned-asset-cannot-change-owner) |
| BUG-02 | The user profile has no account creation date       | Profile     | Medium   | –                                                                               |
| BUG-03 | Transfer errors name the wrong problem              | Finance     | Low      | –                                                                               |
| BUG-04 | Creating an offer puts the status code in `message` | Marketplace | Low      | –                                                                               |
| BUG-05 | The documented logout address does not exist        | Login       | Low      | –                                                                               |

Severity: **High** breaks a business rule, **Medium** loses information the user should see, **Low** is misleading but has no effect on data.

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

## Adding a bug

1. Reproduce it on the pinned app version with a fresh test account.
2. Add a row to the overview and a section with the next free ID, steps, expected and actual results. Name the source of the expected result.
3. If a test covers it, assert the documented behavior, mark the test with `test.fail()` and start the description with the bug ID.

If the documentation does not say what should happen, add the finding to [Other observations](#other-observations) with the next free `OBS` ID.
