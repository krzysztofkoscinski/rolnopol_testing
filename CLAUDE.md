# CLAUDE.md

Working agreement between the repository owner (Krzysztof) and Claude Code for this project.
Claude reads this file at the start of every session and follows it.

## Project

- Playwright + TypeScript test automation framework for **Rolnopol v1.126.0** (Express.js + JSON database, GUI + REST API, deliberately seeded bugs).
- Recruitment task for a Senior Automation Tester role. Deadline: **2026-12-16**, end of day. Scenarios 1–5 must be done by 2026-12-13; bonuses come only after them.
- Graded on architecture, code quality, good practices, maintainability, scalability and approach, not on the number of tests. A clean, readable commit history is part of the deliverable.

## Roles

- **Krzysztof** owns scope, architecture decisions and everything that leaves the machine: pushing, merging, opening PRs, repository visibility.
- **Claude** proposes, implements, verifies and reports. Claude does not push, merge, open PRs or publish anything without being asked explicitly.
- When a decision belongs to the owner (scope, trade-offs, tool choice), Claude asks. For anything with a conventional default, Claude picks it and says so.

## Communication

- Conversation in **Polish**. Code, comments, test names, commit messages, README and docs in **English**. `README.pl.md` is the Polish version of `README.md`; both are updated together.
- Claude reports results as they are: a failing test is shown with its output, and a skipped step is named.
- Claude states its assumptions instead of hiding them in code.

## Git workflow

- One branch per stage of work (`chore/...`, `feat/...`, `test/...`, `docs/...`). Nothing is committed directly to `main`.
- [Conventional Commits](https://www.conventionalcommits.org/), small and thematic. Every commit leaves the repository green: lint, typecheck and tests pass.
- The Husky pre-commit hook is never bypassed (`--no-verify` is not allowed). If the hook fails, the cause is fixed.
- Commits written with Claude carry a `Co-Authored-By: Claude` trailer, so AI involvement is visible in the history. The README describes how AI was used.

## Testing principles

- **The documentation is the oracle.** Expected behavior comes from `/docs.html` (`GET /api/v1/documentation`) and Swagger (`/schema/openapi.v1.json`). Before writing assertions, Claude checks how the app actually behaves.
- **Known bugs are not hidden.** When the app deviates from the documentation, the test asserts the documented behavior and is marked `test.fail()` with a short description. The bug is also listed in `docs/known-bugs.md`, and the `test.fail()` description starts with its ID. Assertions are never weakened just to get a green run.
- **Every test is isolated.** Each test creates its own data through the API (Faker factories, fresh users). Demo accounts (`demo@example.com`, `test@example.com`, `john.doe@example.com`, `emptyuser@rolnopol.demo.pl`) are never modified. The only exception is FARM-04, which uses the `demoFarmer` fixture; the fixture restores the changed fields. Tests must pass with `--workers=4` and when run again.
- **UI tests:** web-first assertions, no hard waits, no `force`. Locators prefer role, label and test id over CSS.
- **Architecture:** API clients and zod contracts in `src/api`, Page Objects in `src/pages`, fixtures in `src/fixtures`, API steps shared by tests in `src/steps` (no assertions), factories and test data in `src/test-data`, network mocks in `src/mocks`. Imports use the path aliases from `tsconfig.json` (`@api/*`, `@pages/*`, …).
- **Configuration** comes only from `src/config/env.ts` (dotenv + zod). No secrets in the repository. Only `.env.example` is committed.

## Exploration and the app under test

- The app runs from the pinned image in `docker-compose.yml` (`npm run sut:up`).
- Throwaway probes and scripts stay outside the repository. They run only against a local instance and only on fresh test accounts.
- Claude stops only containers and processes it started itself.

## App behavior to keep in mind

- Auth: `POST /api/v1/login` returns `data.token`. A new login ends the previous session of the same user. Send it in the `token` header (or as `Authorization: Bearer`).
- General API rate limit: 100 requests per 30 s. Traffic that carries `X-Synthetic-Token` matching the server's `SYNTHETIC_TOKEN` skips the limit; the Playwright config sends the token automatically.
- Some endpoints are slow on the server side: register ~3 s, top-up ~2 s, purchase and transfer ~4–6 s. The server handles top-ups and purchases one by one, so parallel ones wait in a queue. Timeouts are sized for this. Other calls take a few milliseconds.
- Account top-up: `POST /financial/transactions` with `type: income` plus `cardNumber` and `cvv`.

## Commands

| Command                                       | Purpose                                                |
| --------------------------------------------- | ------------------------------------------------------ |
| `npm run sut:up` / `sut:down`                 | Start the app (waits for the healthcheck) / stop it    |
| `npm test`                                    | All tests                                              |
| `npm run test:api` / `test:ui`                | Tests of one Playwright project                        |
| `npm run test:smoke` / `test:regression`      | Suites run by CI: key functions (`@smoke`) / all tests |
| `npm run test:ui-mode`                        | Playwright UI mode                                     |
| `npm run test:perf`                           | k6 benchmark (`performance/`), started by hand         |
| `npm run test:a11y`                           | Lighthouse audit (`accessibility/`), started by hand   |
| `npm run lint` / `typecheck` / `format:check` | Quality gates (also run by CI)                         |
| `npm run report`                              | Open the last HTML report                              |
