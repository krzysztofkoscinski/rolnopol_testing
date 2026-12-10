# rolnopol-playwright-framework

> 🚧 **Work in progress.** The framework and this README are under active development. The status of each part is in [Project status](#project-status).

A test automation framework for **[Rolnopol](https://github.com/jaktestowac/rolnopol)**, a farm management web app, built with **Playwright** and **TypeScript**. It will cover UI end-to-end tests, API tests, hybrid API + UI scenarios and frontend tests on mocked data.

Rolnopol (Express.js, JSON database, GUI + REST API) is a training app with deliberately seeded bugs. The framework tests it as a black box. The app runs from a pinned Docker image, so every run, local or CI, tests the same version (**v1.126.0**).

## Project status

| Area                                                                       | Status     |
| -------------------------------------------------------------------------- | ---------- |
| Project scaffold, strict TypeScript, ESLint, Prettier, Husky + lint-staged | ✅ Done    |
| Environment config (dotenv + zod) and Playwright projects / reporters      | ✅ Done    |
| App under test via Docker Compose with healthcheck                         | ✅ Done    |
| Smoke test (API healthcheck)                                               | ✅ Done    |
| API layer: clients, zod contracts, Faker factories, fixtures               | 🔜 Next    |
| Scenario 4: marketplace rules (API)                                        | 🔜 Planned |
| Scenarios 1–2: login and farm setup (UI, Page Object Model)                | 🔜 Planned |
| Scenario 3: marketplace sale between two users (API + UI)                  | 🔜 Planned |
| Scenario 5: balance and transaction history (frontend on mocked data)      | 🔜 Planned |
| GitHub Actions CI with HTML report artifact                                | 🔜 Planned |
| Documentation of bugs found in the app                                     | 🔜 Planned |

## Quick start

### Prerequisites

| Tool                       | Version                        | Check                    |
| -------------------------- | ------------------------------ | ------------------------ |
| Node.js                    | 22 or newer (`.nvmrc` pins 24) | `node -v`                |
| Docker with Docker Compose | Recent stable release          | `docker compose version` |
| Git                        | Any recent version             | `git --version`          |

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

### npm scripts

| Script                                     | What it does                                         |
| ------------------------------------------ | ---------------------------------------------------- |
| `npm test`                                 | Run all tests                                        |
| `npm run test:api`                         | API tests only (`api` project)                       |
| `npm run test:ui`                          | UI tests only (`chromium` project)                   |
| `npm run test:smoke`                       | Tests tagged `@smoke`                                |
| `npm run test:headed`                      | Run with a visible browser                           |
| `npm run test:ui-mode`                     | Open Playwright UI mode                              |
| `npm run report`                           | Open the last HTML report                            |
| `npm run sut:up` / `sut:down` / `sut:logs` | Start, stop or follow the logs of the app under test |
| `npm run lint` / `lint:fix`                | ESLint                                               |
| `npm run format` / `format:check`          | Prettier                                             |
| `npm run typecheck`                        | TypeScript type check                                |

## Configuration

Configuration is loaded once in [`src/config/env.ts`](src/config/env.ts) and validated with zod. A missing or invalid value stops the run at once with a readable error.

Precedence, highest first: real environment variables, `.env.<TEST_ENV>`, `.env`. Only `.env.example` is committed.

| Variable          | Default                 | Purpose                                                                                                                                 |
| ----------------- | ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `TEST_ENV`        | `local`                 | Environment name (`local`, `docker`, `ci`); also selects an optional `.env.<TEST_ENV>` file                                             |
| `BASE_URL`        | `http://localhost:3000` | URL of the app under test                                                                                                               |
| `SYNTHETIC_TOKEN` | –                       | Shared secret passed to the app container and sent with test requests, so tests skip the app's general rate limit (100 requests / 30 s) |
| `WORKERS`         | Playwright default      | Number of parallel workers                                                                                                              |

## Tech stack

| Category       | Tool                                                  | Purpose in this repo                                                                      | Status |
| -------------- | ----------------------------------------------------- | ----------------------------------------------------------------------------------------- | ------ |
| Test runner    | Playwright Test                                       | UI, API and mocked-frontend tests, fixtures, parallel workers, retries, tracing           | ✅     |
| Language       | TypeScript (strict mode)                              | Type-safe Page Objects, API clients and test data                                         | ✅     |
| Runtime        | Node.js and npm                                       | Runs the tests; `package-lock.json` pins dependency versions                              | ✅     |
| App under test | Docker + Docker Compose                               | Starts Rolnopol from a pinned image tag, the same locally and in CI                       | ✅     |
| Linting        | ESLint + typescript-eslint + eslint-plugin-playwright | Static analysis, including Playwright rules such as no missing `await` and no hard waits  | ✅     |
| Formatting     | Prettier                                              | One code style, applied automatically                                                     | ✅     |
| Git hooks      | Husky + lint-staged                                   | Lint and format staged files, then type check, before each commit                         | ✅     |
| Configuration  | dotenv + zod                                          | Loads `.env` per environment and fails fast on invalid variables                          | ✅     |
| Reporting      | Playwright HTML + JUnit reporters                     | HTML report for people, JUnit XML for CI; trace, screenshot and video on failure          | ✅     |
| API contracts  | zod                                                   | Validates API response schemas in tests                                                   | 🔜     |
| Test data      | Faker                                                 | Unique users and farm resources for each test                                             | 🔜     |
| CI/CD          | GitHub Actions                                        | Lint, type check and tests on every push and pull request; report uploaded as an artifact | 🔜     |

### Why these tools

- **Playwright Test, not Cypress.** One runner covers both UI and API tests. It has built-in parallel workers and can open several browser contexts in one test, which the two-user marketplace scenario needs. Its `page.route()` handles network mocking.
- **Docker, not a local clone of the app.** With a pinned image tag, everyone, CI included, tests the same Rolnopol version with no extra setup.
- **Custom fixtures, not `beforeEach` hooks.** Page Objects, API clients and test users are injected into tests, so each test declares only what it needs.
- **zod for config and contracts.** One library checks both environment variables at startup and API responses in tests, with readable errors in both places.
- **Faker, not static fixtures.** Each test creates its own data, so tests stay independent and can run in parallel against the shared JSON database.
- **ESLint + Prettier + Husky.** Problems are caught before a commit, not in review, and code style is never up for discussion.

## Project structure

```
.
├── src/
│   ├── config/env.ts        # validated environment config
│   ├── api/                 # 🔜 API clients and zod schemas
│   ├── pages/               # 🔜 Page Objects
│   ├── fixtures/            # 🔜 custom Playwright fixtures
│   ├── test-data/           # 🔜 Faker factories and static test data
│   └── mocks/               # 🔜 network mock payloads
├── tests/
│   ├── api/                 # API tests (Playwright project: api)
│   └── ui/                  # 🔜 UI, hybrid and mocked tests (project: chromium)
├── docker-compose.yml       # app under test, pinned version + healthcheck
├── playwright.config.ts     # projects, reporters, timeouts, shared headers
├── eslint.config.mjs        # ESLint flat config
├── tsconfig.json            # strict TypeScript + path aliases (@api/*, @pages/*, …)
└── CLAUDE.md                # working agreement with the AI assistant
```

## Use of AI

The framework is built with help from Claude Code (an AI coding assistant). The rules of that collaboration, including roles, git workflow and testing principles, are in [`CLAUDE.md`](CLAUDE.md). Commits made with AI assistance carry a `Co-Authored-By: Claude` trailer. Every change is reviewed and approved by the repository owner. A fuller description will be added when the project is finished.

## Recommended VS Code extensions

Playwright Test for VS Code, ESLint, Prettier and EditorConfig. VS Code suggests them automatically from [`.vscode/extensions.json`](.vscode/extensions.json).
