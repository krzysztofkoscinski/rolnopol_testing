# rolnopol-playwright-framework

**English** | [Polski](README.pl.md)

[![CI](https://github.com/krzysztofkoscinski/rolnopol_testing/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/krzysztofkoscinski/rolnopol_testing/actions/workflows/ci.yml)

A test automation framework for **[Rolnopol](https://github.com/jaktestowac/rolnopol)**, a farm management web app, built with **Playwright** and **TypeScript**. It has 15 API tests and 19 UI tests. The UI tests include hybrid scenarios that prepare data and check results through the API, and frontend tests on mocked data.

Rolnopol (Express.js, JSON database, GUI + REST API) is a training app with deliberately seeded bugs. The framework tests it as a black box. The app runs from a pinned Docker image, so every run, local or CI, tests the same version (**v1.126.0**).

## What is tested

| Scenario                           | How it is tested                                                                               | Test cases      |
| ---------------------------------- | ---------------------------------------------------------------------------------------------- | --------------- |
| 1. Login and session               | UI, with negative cases                                                                        | AUTH-01–AUTH-06 |
| 2. Farm setup                      | UI, with the user and test data prepared through the API                                       | FARM-01–FARM-03 |
| 3. Marketplace sale                | Hybrid: users and money through the API, the trade between two users in the browser            | SALE-01–SALE-02 |
| 4. Marketplace rules               | API, data-driven: no overdraft, offer availability, simultaneous purchases, assigned assets    | MKT-01–MKT-13   |
| 5. Balance and transaction history | Frontend on mocked data, plus an API test that checks the mocks' contract against the real app | FIN-01–FIN-08   |
| 6. Returning farmer                | UI, with an existing demo account: search in a long list, editing a field                      | FARM-04         |

HC-01 also checks that the app is up and runs the pinned version.

More details:

- [Test cases](docs/test-cases.md): every automated test case, with its steps and expected results.
- [Known bugs](docs/known-bugs.md): where the app deviates from its documentation, and which tests cover it.

## Quick start

### Prerequisites

| Tool                       | Version                           | Check                    |
| -------------------------- | --------------------------------- | ------------------------ |
| Node.js                    | 22.19 or newer (`.nvmrc` pins 24) | `node -v`                |
| Docker with Docker Compose | Recent stable release             | `docker compose version` |
| Git                        | Any recent version                | `git --version`          |

### Run

```bash
# 1. Clone and install dependencies
git clone https://github.com/krzysztofkoscinski/rolnopol_testing.git
cd rolnopol_testing
npm ci

# 2. Install the browser used by UI tests
npx playwright install chromium        # on Linux CI: npx playwright install --with-deps chromium

# 3. Create local config (defaults work out of the box)
cp .env.example .env

# 4. Start Rolnopol (returns once the healthcheck passes)
npm run sut:up

# 5. Run the tests and open the report
npm test
npm run report

# 6. Stop Rolnopol when done
npm run sut:down
```

The app is served on `http://localhost:3000`. If that port is taken, set `SUT_PORT` and `BASE_URL` in `.env` to another port, for example `3100`.

Start the app with `npm run sut:up`, not by hand. A container started without `SYNTHETIC_TOKEN` limits traffic to 100 requests per 30 seconds, and UI tests then fail with "Too many requests".

### Reading the results

A full run ends with all tests passed, even though the app has known bugs. Tests that hit a known bug (FARM-03, FIN-07 and MKT-11) assert the documented behavior and are marked with `test.fail()`, so Playwright expects them to fail. Once the bug is fixed in the app, such a test is reported as failed with "Expected to fail, but passed". That is the signal to remove the `test.fail()` mark.

### npm scripts

| Script                                     | What it does                                         |
| ------------------------------------------ | ---------------------------------------------------- |
| `npm test`                                 | Run all tests                                        |
| `npm run test:api`                         | API tests only (`api` project)                       |
| `npm run test:ui`                          | UI tests only (`chromium` project)                   |
| `npm run test:smoke`                       | Smoke suite: the key functions, tagged `@smoke`      |
| `npm run test:regression`                  | Regression suite: all tests, same as `npm test`      |
| `npm run test:headed`                      | Run with a visible browser (no effect on API tests)  |
| `npm run test:ui-mode`                     | Open Playwright UI mode                              |
| `npm run test:perf`                        | Performance benchmark in k6 (about 2.5 minutes)      |
| `npm run test:a11y`                        | Accessibility audit in Lighthouse (a few minutes)    |
| `npm run report`                           | Open the last HTML report                            |
| `npm run sut:up` / `sut:down` / `sut:logs` | Start, stop or follow the logs of the app under test |
| `npm run lint` / `lint:fix`                | ESLint                                               |
| `npm run format` / `format:check`          | Prettier                                             |
| `npm run typecheck`                        | TypeScript type check                                |

## Configuration

Configuration is loaded once in [`src/config/env.ts`](src/config/env.ts) and validated with zod. Every variable has a default or is optional. An invalid value stops the run at once with a readable error.

Precedence, highest first: real environment variables, `.env.<TEST_ENV>`, `.env`. Only `.env.example` is committed.

| Variable          | Default                 | Purpose                                                                                                                                 |
| ----------------- | ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `TEST_ENV`        | `local`                 | Environment name (`local`, `docker`, `ci`); when set as a real environment variable, also selects an optional `.env.<TEST_ENV>` file    |
| `BASE_URL`        | `http://localhost:3000` | URL of the app under test                                                                                                               |
| `SUT_PORT`        | `3000`                  | Local port of the app container. Read by `docker-compose.yml`, not by the tests; keep it in line with `BASE_URL`                        |
| `API_VERSION`     | `v1`                    | API version used to build the API URL. Only `v1` is supported                                                                           |
| `SYNTHETIC_TOKEN` | –                       | Shared secret passed to the app container and sent with test requests, so tests skip the app's general rate limit (100 requests / 30 s) |
| `WORKERS`         | Playwright default      | Number of parallel workers                                                                                                              |
| `CI`              | `false`                 | Turns on one retry, the GitHub reporter and `forbidOnly`                                                                                |

## Continuous integration

The [CI workflow](.github/workflows/ci.yml) runs one of two test suites:

| Suite      | Tests                                             | When it runs                                            |
| ---------- | ------------------------------------------------- | ------------------------------------------------------- |
| Smoke      | 5 tests, one for each key function (tag `@smoke`) | Every push to `main`, on demand                         |
| Regression | All tests                                         | Every pull request, every night at 01:17 UTC, on demand |

To start a suite by hand, open **Actions → CI → Run workflow** on GitHub and choose the branch and the suite.

Each run has two jobs:

1. **Lint and type check:** ESLint, Prettier and TypeScript. If this job fails, the tests do not start.
2. **Playwright tests:** starts Rolnopol with Docker Compose and runs the suite. A failed test is retried once.

The HTML report and the JUnit file are kept for 14 days as the `playwright-report-<suite>` artifact of each run. To see the report with traces, unpack the artifact and run `npx playwright show-report <folder>/playwright-report`.

## Performance benchmark

A [k6 script](performance/benchmark.ts) measures how fast the app answers its most common reads: fields, marketplace offers and the account. Ten virtual users send requests without pauses for two minutes, after a short warm-up.

Start it with `npm run test:perf`. k6 does not need to be installed, because it runs in a container.

To run it on GitHub, open **Actions → Performance benchmark → Run workflow**. The result appears in the summary of the run, together with the processor of the machine.

The result shows the throughput, the latency (p50, p95 and p99) and the share of failed requests. A run fails only when 1% or more of the requests fail. There is no limit for speed, and the benchmark never starts by itself or blocks a pull request, for two reasons:

- The app's version is pinned, so its performance does not change between runs. A limit would react to the machine, not to the app.
- Results vary a lot without any change in the app. On one computer, p99 ranged from 25 to 33 ms in three runs in a row. Throughput was about 550 requests per second in those runs, but only 427 later the same day.

A limit makes sense when the app's version changes. To detect a drop of 15%, for example, measure the old and the new version on the same machine in the same run, several times in turns, and compare the medians.

## Accessibility audit

[The audit](accessibility/audit.ts) checks nine pages with Lighthouse, four public ones and five that need a login, for which it creates a new user. Start the app, then run `npm run test:a11y`. It takes a few minutes and prints a text report with the score of each page, the problems and the elements they concern. Full HTML reports are saved in `accessibility-report/`.

To run it on GitHub, open **Actions → Accessibility audit → Run workflow**. The text report appears in the summary of the run, and the HTML reports are in the `accessibility-report` artifact.

The audit fails only when a page cannot be checked. The app's documentation makes no accessibility promises, so there is no minimum score. The problems found are described in [OBS-06](docs/known-bugs.md#obs-06-accessibility-problems-on-several-pages).

Lighthouse is downloaded with `npx` in a pinned version, only when the audit runs, so it does not slow down the installation of the project.

## Tech stack

| Category       | Tool                                                  | Purpose in this repo                                                                                                                             |
| -------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Test runner    | Playwright Test                                       | UI, API and mocked-frontend tests, fixtures, parallel workers, retries, tracing                                                                  |
| Language       | TypeScript (strict mode)                              | Type-safe Page Objects, API clients, fixtures and test data                                                                                      |
| Runtime        | Node.js and npm                                       | Runs the tests; `package-lock.json` pins dependency versions                                                                                     |
| App under test | Docker + Docker Compose                               | Starts Rolnopol from a pinned image tag                                                                                                          |
| Linting        | ESLint + typescript-eslint + eslint-plugin-playwright | Static analysis, including Playwright rules such as no missing `await` and no hard waits                                                         |
| Formatting     | Prettier                                              | One code style, applied automatically                                                                                                            |
| Git hooks      | Husky + lint-staged                                   | Lint and format staged files, then type check, before each commit                                                                                |
| Configuration  | dotenv + zod                                          | Loads `.env` per environment and fails fast on invalid variables                                                                                 |
| Reporting      | Playwright HTML + JUnit reporters                     | HTML report for people, JUnit XML for CI tools; trace on failure, plus screenshot and video in UI tests                                          |
| API contracts  | zod                                                   | Validates API response schemas in tests                                                                                                          |
| Test data      | Faker                                                 | Unique users and farm resources for each test                                                                                                    |
| Performance    | k6                                                    | Measures throughput and latency, started by hand                                                                                                 |
| Accessibility  | Lighthouse                                            | Audits the main pages, started by hand                                                                                                           |
| CI/CD          | GitHub Actions                                        | Lint, type check and regression tests on every pull request and every night, smoke tests on every push to `main`; report uploaded as an artifact |

### Why these tools

- **Playwright Test, not Cypress.** One runner covers both UI and API tests. It has built-in parallel workers and can open several browser contexts in one test, which the two-user marketplace scenario needs. Its `page.route()` handles network mocking.
- **Docker, not a local clone of the app.** With a pinned image tag, everyone tests the same Rolnopol version with no extra setup.
- **zod for config and contracts.** One library checks both environment variables at startup and API responses in tests, with readable errors in both places. Mocked responses are typed with the same contracts, and an API test checks those contracts against the real app.
- **Faker, not static fixtures.** Each test creates its own data, so tests stay independent and can run in parallel against the shared JSON database.
- **ESLint + Prettier + Husky.** Problems are caught before a commit, not in review, and code style is never up for discussion.

## Architecture

Each layer has one job. Tests describe business scenarios and contain the assertions. How to click, send a request or create a user is hidden in the layers below.

```mermaid
flowchart TD
    tests["tests/<br/>scenarios and assertions"] --> fixtures["src/fixtures<br/>prepare everything a test needs"]
    tests --> steps["src/steps<br/>API steps shared by tests"]
    fixtures --> pages["src/pages<br/>Page Objects: locators and actions"]
    fixtures --> api["src/api<br/>API clients and zod contracts"]
    fixtures --> mocks["src/mocks<br/>network mocks"]
    fixtures --> data["src/test-data<br/>Faker factories"]
    tests --> data
    steps --> data
    mocks -- "typed with the same contracts" --> api
    api --> config["src/config<br/>validated environment"]
```

### Key decisions

| Decision                                                                | Why                                                                                                                       | Cost                                                      |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| **Tests register their own users**                                      | Tests do not depend on each other, so they can run in parallel and in any order                                           | Registration takes about 3 s per user                     |
| **Test data is created through the API**                                | UI tests spend time only on what they check, and setup does not break when a form changes                                 | API clients have to be maintained as well                 |
| **Fixtures provide Page Objects, users and API clients**                | A test lists what it needs and gets only that. Hooks are used only for a step shared by a whole group, such as logging in | Newcomers have to learn where things come from            |
| **Page Objects contain no assertions**                                  | The same page can be used in positive and negative tests, and the expected result is visible in the test                  | Tests are slightly longer                                 |
| **API clients return the status and body instead of throwing an error** | Negative tests can check rejected requests. `data()` validates the contract when a test needs the content                 | A test has to call `data()` to notice a failed setup step |
| **Mocks use the same contracts as API tests**                           | FIN-01 checks these contracts against the real app, so outdated mocks are noticed                                         | The contracts cover only the endpoints that the tests use |
| **Known bugs are marked with `test.fail()`**                            | The run stays green, the expectation stays correct, and a fix in the app is noticed                                       | The marks have to be removed after a fix                  |

### How to add a test

1. **Choose the level.** Business rules go to `tests/api`, user paths to `tests/ui`. Use mocks for states that are hard to get from the real app, such as server errors.
2. **Take what you need from fixtures:** `createUser` or `user` for accounts, `loginAs` for a logged-in browser, and Page Objects by name.
3. **Add what is missing in the right layer:** a new page in `src/pages` with its fixture in `ui.fixture.ts`, or a new endpoint as a client method with a zod schema in `src/api`.
4. **Give the test the next free ID** and describe it in [test cases](docs/test-cases.md). Add `@smoke` only if it covers a key function that is not in the smoke suite yet.

A new browser is one more project in `playwright.config.ts`. A new environment needs a `.env.<TEST_ENV>` file and its name on the list in `src/config/env.ts`.

## Project structure

```
.
├── .github/workflows/       # CI, performance and accessibility workflows
├── src/
│   ├── config/              # validated environment config, shared timeouts
│   ├── api/                 # API clients and zod schemas
│   ├── pages/               # Page Objects and shared components
│   ├── fixtures/            # custom Playwright fixtures
│   ├── steps/               # API steps shared by tests
│   ├── test-data/           # Faker factories and static test data
│   └── mocks/               # network mocks for frontend tests
├── tests/
│   ├── api/                 # API tests (Playwright project: api)
│   └── ui/                  # UI, hybrid and mocked tests (project: chromium)
├── performance/             # k6 benchmark
├── accessibility/           # Lighthouse audit
├── docs/                    # test cases and known bugs
├── docker-compose.yml       # app under test, pinned version + healthcheck
├── playwright.config.ts     # projects, reporters, timeouts, shared headers
├── eslint.config.mjs        # ESLint flat config
├── tsconfig.json            # strict TypeScript + path aliases (@api/*, @pages/*, …)
└── CLAUDE.md                # working agreement with the AI assistant
```

## Assumptions

- **The app's documentation is the oracle.** Expected results come from `/docs.html` and the API specification. When the app behaves differently, the test keeps the documented expectation and the difference goes to [known bugs](docs/known-bugs.md).
- **Tests create their own users and data** through the API, so tests can run in parallel and repeatedly on the same instance. The only exception is FARM-04, which edits a field of a demo account and restores it afterwards. It must not run several times at once, for example with `--repeat-each` on many workers.
- **The app is a disposable local container.** Tests do not clean up after themselves. Its data is kept inside the container, so `npm run sut:down` removes it.
- **Test traffic skips the general rate limit** by sending a shared token, a mechanism that the app provides for monitoring. Without it, parallel runs would exceed 100 requests per 30 seconds.
- **UI tests use only the app itself.** Requests to other hosts, such as the icon font's CDN, are blocked, so a slow third party cannot break a run.

## Limitations

- **Browsers:** only desktop Chromium. Firefox, WebKit and mobile sizes would be additional Playwright projects in the configuration. The layout on a phone screen was checked once, outside the automated tests, and the problems are described in [OBS-05](docs/known-bugs.md#obs-05-some-pages-do-not-fit-on-a-phone-screen).
- **Modules left out:** those behind feature flags (such as alerts, contact form and map), and admin roles, because the documentation gives no admin account.
- **Accessibility:** the [Lighthouse audit](#accessibility-audit) reports problems but sets no minimum score. Keyboard use and screen readers are not tested.
- **Types of testing left out:** visual and security tests.
- **Performance:** the [benchmark](#performance-benchmark) covers only reads and has no limit for speed, because the app's documentation sets no performance targets.
- **Rate limiting is not tested,** because test traffic skips it.
- **Bugs without a test:** BUG-02 to BUG-05 are documented, but no automated test covers them.
- **One retry in CI:** a test that passes only on the second attempt does not fail the run. The report marks it as "flaky", and it should be investigated.

## Author

Krzysztof Kościński. I use two GitHub accounts, [krzysztofkoscinski](https://github.com/krzysztofkoscinski) and [akudama-ghost](https://github.com/akudama-ghost), and the commit history contains both. Commits from either account are equally my work, created together with Claude Code as described below.

## Use of AI

This framework was built together with Claude Code, an AI coding assistant. Most of the code and documentation was written by the assistant, under the direction of the repository owner.

| Owner                                                               | AI assistant                                                     |
| ------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Chose the scope, the five scenarios, the tools and the architecture | Explored the app and its documentation, and proposed solutions   |
| Set the rules of the collaboration in [`CLAUDE.md`](CLAUDE.md)      | Wrote the code, tests and documentation according to those rules |
| Questioned results, corrected mistakes and approved commits         | Ran the checks and reported the results, including failures      |
| Merged every pull request                                           | Did not push, merge or publish anything without being asked      |

How the results were checked:

- **Tests were run against the real app,** repeatedly and in parallel, not only reviewed as code.
- **Bugs were reproduced on the running app** before they were added to the list.
- **The assistant made mistakes, and they were corrected.** For example, it first failed to reproduce the decimal separator bug (BUG-06), because it tried only a dot. The owner pointed out the comma, and that confirmed the bug.

Commits made with the assistant carry a `Co-Authored-By: Claude` trailer.

## Recommended VS Code extensions

Playwright Test for VS Code, ESLint, Prettier and EditorConfig. VS Code suggests them automatically from [`.vscode/extensions.json`](.vscode/extensions.json).
