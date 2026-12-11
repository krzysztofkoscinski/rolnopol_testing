# rolnopol-playwright-framework

**English** | [Polski](#wersja-polska)

[![CI](https://github.com/krzysztofkoscinski/rolnopol_testing/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/krzysztofkoscinski/rolnopol_testing/actions/workflows/ci.yml)

A test automation framework for **[Rolnopol](https://github.com/jaktestowac/rolnopol)**, a farm management web app, built with **Playwright** and **TypeScript**. It has 15 API tests and 18 UI tests. The UI tests include hybrid scenarios that prepare data and check results through the API, and frontend tests on mocked data.

Rolnopol (Express.js, JSON database, GUI + REST API) is a training app with deliberately seeded bugs. The framework tests it as a black box. The app runs from a pinned Docker image, so every run, local or CI, tests the same version (**v1.126.0**).

## What is tested

| Scenario                           | How it is tested                                                                               | Test cases      |
| ---------------------------------- | ---------------------------------------------------------------------------------------------- | --------------- |
| 1. Login and session               | UI, with negative cases                                                                        | AUTH-01–AUTH-06 |
| 2. Farm setup                      | UI, with the user and test data prepared through the API                                       | FARM-01–FARM-03 |
| 3. Marketplace sale                | Hybrid: users and money through the API, the trade between two users in the browser            | SALE-01–SALE-02 |
| 4. Marketplace rules               | API, data-driven: no overdraft, offer availability, simultaneous purchases, assigned assets    | MKT-01–MKT-13   |
| 5. Balance and transaction history | Frontend on mocked data, plus an API test that checks the mocks' contract against the real app | FIN-01–FIN-08   |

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
- **Custom fixtures, not `beforeEach` hooks.** Page Objects, API clients and test users are injected into tests, so each test declares only what it needs.
- **zod for config and contracts.** One library checks both environment variables at startup and API responses in tests, with readable errors in both places. Mocked responses are typed with the same contracts, and an API test checks those contracts against the real app.
- **Faker, not static fixtures.** Each test creates its own data, so tests stay independent and can run in parallel against the shared JSON database.
- **ESLint + Prettier + Husky.** Problems are caught before a commit, not in review, and code style is never up for discussion.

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
- **Each test creates its own users and data** through the API. The app's demo accounts are never changed, so tests can run in parallel and repeatedly on the same instance.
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

---

<a id="wersja-polska"></a>

# rolnopol-playwright-framework (wersja polska)

[English](#rolnopol-playwright-framework) | **Polski**

[![CI](https://github.com/krzysztofkoscinski/rolnopol_testing/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/krzysztofkoscinski/rolnopol_testing/actions/workflows/ci.yml)

Framework do automatyzacji testów aplikacji **[Rolnopol](https://github.com/jaktestowac/rolnopol)** do zarządzania gospodarstwem rolnym, zbudowany na **Playwright** i **TypeScript**. Zawiera 15 testów API i 18 testów UI. Wśród testów UI są scenariusze hybrydowe, które przygotowują dane i sprawdzają wyniki przez API, oraz testy frontendu na zamockowanych danych.

Rolnopol (Express.js, baza JSON, GUI + REST API) to aplikacja szkoleniowa z celowo wprowadzonymi błędami. Framework testuje ją jako czarną skrzynkę. Aplikacja działa z obrazu Dockera o przypiętej wersji, więc każde uruchomienie, lokalne czy w CI, testuje tę samą wersję (**v1.126.0**).

## Co jest testowane

| Scenariusz                     | Sposób testowania                                                                                | Przypadki       |
| ------------------------------ | ------------------------------------------------------------------------------------------------ | --------------- |
| 1. Logowanie i sesja           | UI, także przypadki negatywne                                                                    | AUTH-01–AUTH-06 |
| 2. Konfiguracja gospodarstwa   | UI, użytkownik i dane przygotowane przez API                                                     | FARM-01–FARM-03 |
| 3. Sprzedaż na marketplace     | Test hybrydowy: użytkownicy i pieniądze przez API, transakcja dwóch użytkowników w przeglądarce  | SALE-01–SALE-02 |
| 4. Reguły marketplace          | API, testy parametryzowane: brak debetu, dostępność ofert, jednoczesne zakupy, przypisane zasoby | MKT-01–MKT-13   |
| 5. Saldo i historia transakcji | Frontend na mockach oraz test API, który sprawdza kontrakt mocków na prawdziwej aplikacji        | FIN-01–FIN-08   |

Dodatkowo HC-01 sprawdza, czy aplikacja działa i ma przypiętą wersję.

Szczegóły (oba dokumenty są po angielsku):

- [Przypadki testowe](docs/test-cases.md): wszystkie zautomatyzowane przypadki z krokami i oczekiwanymi wynikami.
- [Znane błędy](docs/known-bugs.md): miejsca, w których aplikacja odbiega od swojej dokumentacji, i testy, które je obejmują.

## Szybki start

### Wymagania

| Narzędzie               | Wersja                                  | Sprawdzenie              |
| ----------------------- | --------------------------------------- | ------------------------ |
| Node.js                 | 22.19 lub nowszy (`.nvmrc` przypina 24) | `node -v`                |
| Docker z Docker Compose | Aktualna stabilna wersja                | `docker compose version` |
| Git                     | Dowolna aktualna wersja                 | `git --version`          |

### Uruchomienie

```bash
# 1. Sklonuj repozytorium i zainstaluj zależności
git clone https://github.com/krzysztofkoscinski/rolnopol_testing.git
cd rolnopol_testing
npm ci

# 2. Zainstaluj przeglądarkę dla testów UI
npx playwright install chromium        # w CI na Linuksie: npx playwright install --with-deps chromium

# 3. Utwórz lokalną konfigurację (domyślne wartości działają od razu)
cp .env.example .env

# 4. Uruchom Rolnopol (polecenie kończy się, gdy healthcheck przejdzie)
npm run sut:up

# 5. Uruchom testy i otwórz raport
npm test
npm run report

# 6. Zatrzymaj Rolnopol po zakończeniu
npm run sut:down
```

Aplikacja działa pod adresem `http://localhost:3000`. Jeśli port jest zajęty, ustaw w `.env` zmienne `SUT_PORT` i `BASE_URL` na inny port, np. `3100`.

Uruchamiaj aplikację przez `npm run sut:up`, a nie ręcznie. Kontener uruchomiony bez `SYNTHETIC_TOKEN` ogranicza ruch do 100 zapytań na 30 sekund, a testy UI kończą się wtedy błędem „Too many requests”.

### Jak czytać wyniki

Pełne uruchomienie kończy się zaliczeniem wszystkich testów, mimo że aplikacja ma znane błędy. Testy, które trafiają na znany błąd (FARM-03, FIN-07 i MKT-11), sprawdzają zachowanie opisane w dokumentacji i mają oznaczenie `test.fail()`, więc Playwright oczekuje, że się nie powiodą. Gdy błąd w aplikacji zostanie naprawiony, taki test zostanie zgłoszony jako nieudany z komunikatem „Expected to fail, but passed”. To sygnał, żeby usunąć `test.fail()`.

### Skrypty npm

| Skrypt                                     | Co robi                                                        |
| ------------------------------------------ | -------------------------------------------------------------- |
| `npm test`                                 | Uruchamia wszystkie testy                                      |
| `npm run test:api`                         | Tylko testy API (projekt `api`)                                |
| `npm run test:ui`                          | Tylko testy UI (projekt `chromium`)                            |
| `npm run test:smoke`                       | Zestaw smoke: najważniejsze funkcje, tag `@smoke`              |
| `npm run test:regression`                  | Zestaw regresji: wszystkie testy, tak samo jak `npm test`      |
| `npm run test:headed`                      | Uruchomienie z widoczną przeglądarką (bez wpływu na testy API) |
| `npm run test:ui-mode`                     | Otwiera tryb UI Playwrighta                                    |
| `npm run test:perf`                        | Pomiar wydajności w k6 (około 2,5 minuty)                      |
| `npm run test:a11y`                        | Audyt dostępności w Lighthouse (kilka minut)                   |
| `npm run report`                           | Otwiera ostatni raport HTML                                    |
| `npm run sut:up` / `sut:down` / `sut:logs` | Start, zatrzymanie lub podgląd logów testowanej aplikacji      |
| `npm run lint` / `lint:fix`                | ESLint                                                         |
| `npm run format` / `format:check`          | Prettier                                                       |
| `npm run typecheck`                        | Sprawdzenie typów TypeScript                                   |

## Konfiguracja

Konfiguracja jest wczytywana raz, w [`src/config/env.ts`](src/config/env.ts), i sprawdzana przez zod. Każda zmienna ma wartość domyślną albo jest opcjonalna. Błędna wartość od razu przerywa uruchomienie z czytelnym komunikatem.

Kolejność ważności, od najwyższej: prawdziwe zmienne środowiskowe, `.env.<TEST_ENV>`, `.env`. Do repozytorium trafia tylko `.env.example`.

| Zmienna           | Domyślnie               | Do czego służy                                                                                                                                   |
| ----------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `TEST_ENV`        | `local`                 | Nazwa środowiska (`local`, `docker`, `ci`); ustawiona jako prawdziwa zmienna środowiskowa wybiera też opcjonalny plik `.env.<TEST_ENV>`          |
| `BASE_URL`        | `http://localhost:3000` | Adres testowanej aplikacji                                                                                                                       |
| `SUT_PORT`        | `3000`                  | Lokalny port kontenera aplikacji. Czyta go `docker-compose.yml`, a nie testy; musi zgadzać się z `BASE_URL`                                      |
| `API_VERSION`     | `v1`                    | Wersja API używana w adresie API. Obsługiwana jest tylko `v1`                                                                                    |
| `SYNTHETIC_TOKEN` | –                       | Wspólny sekret przekazywany do kontenera aplikacji i wysyłany z zapytaniami testów, dzięki czemu testy omijają ogólny limit zapytań (100 / 30 s) |
| `WORKERS`         | domyślnie Playwright    | Liczba równoległych workerów                                                                                                                     |
| `CI`              | `false`                 | Włącza jedno ponowienie, reporter GitHub i `forbidOnly`                                                                                          |

## Ciągła integracja (CI)

[Workflow CI](.github/workflows/ci.yml) uruchamia jeden z dwóch zestawów testów:

| Zestaw   | Testy                                                  | Kiedy działa                                               |
| -------- | ------------------------------------------------------ | ---------------------------------------------------------- |
| Smoke    | 5 testów, po jednym na kluczową funkcję (tag `@smoke`) | Przy każdym pushu do `main`, na żądanie                    |
| Regresja | Wszystkie testy                                        | Przy każdym pull requeście, co noc o 01:17 UTC, na żądanie |

Żeby uruchomić zestaw ręcznie, otwórz na GitHubie **Actions → CI → Run workflow** i wybierz branch oraz zestaw.

Każdy przebieg ma dwa kroki:

1. **Lint i sprawdzenie typów:** ESLint, Prettier i TypeScript. Jeśli ten krok się nie powiedzie, testy nie ruszają.
2. **Testy Playwright:** uruchamia Rolnopol przez Docker Compose i wybrany zestaw. Nieudany test jest ponawiany raz.

Raport HTML i plik JUnit są przechowywane przez 14 dni jako artefakt `playwright-report-<zestaw>` każdego przebiegu. Żeby zobaczyć raport z trace, rozpakuj artefakt i uruchom `npx playwright show-report <folder>/playwright-report`.

## Pomiar wydajności

[Skrypt k6](performance/benchmark.ts) mierzy, jak szybko aplikacja odpowiada na najczęstsze odczyty: pola, oferty marketplace i konto. Dziesięciu wirtualnych użytkowników wysyła zapytania bez przerw przez dwie minuty, po krótkiej rozgrzewce.

Pomiar uruchamia `npm run test:perf`. Nie trzeba instalować k6, bo działa w kontenerze.

Żeby uruchomić go na GitHubie, otwórz **Actions → Performance benchmark → Run workflow**. Wynik pojawia się w podsumowaniu przebiegu, razem z nazwą procesora maszyny.

Wynik pokazuje przepustowość, opóźnienia (p50, p95 i p99) i odsetek nieudanych zapytań. Przebieg kończy się błędem tylko wtedy, gdy nie powiedzie się co najmniej 1% zapytań. Pomiar nie ma progu szybkości, nie uruchamia się sam i nie blokuje pull requestów z dwóch powodów:

- Wersja aplikacji jest przypięta, więc jej wydajność nie zmienia się między przebiegami. Próg reagowałby na maszynę, a nie na aplikację.
- Wyniki mocno się wahają bez żadnej zmiany w aplikacji. Na jednym komputerze p99 wynosiło od 25 do 33 ms w trzech pomiarach z rzędu. Przepustowość wynosiła wtedy około 550 zapytań na sekundę, ale później tego samego dnia tylko 427.

Próg ma sens przy zmianie wersji aplikacji. Żeby wykryć np. spadek o 15%, trzeba zmierzyć starą i nową wersję na tej samej maszynie, w tym samym przebiegu, po kilka razy na zmianę, i porównać mediany.

## Audyt dostępności

[Audyt](accessibility/audit.ts) sprawdza w Lighthouse dziewięć stron: cztery publiczne i pięć wymagających logowania, dla których tworzy nowego użytkownika. Uruchom aplikację, a potem `npm run test:a11y`. Trwa to kilka minut, a na końcu wypisuje raport tekstowy z wynikiem każdej strony, problemami i elementami, których dotyczą. Pełne raporty HTML trafiają do `accessibility-report/`.

Żeby uruchomić go na GitHubie, otwórz **Actions → Accessibility audit → Run workflow**. Raport tekstowy pojawia się w podsumowaniu przebiegu, a raporty HTML są w artefakcie `accessibility-report`.

Audyt kończy się błędem tylko wtedy, gdy strony nie da się sprawdzić. Dokumentacja aplikacji nie obiecuje dostępności, więc nie ma minimalnego wyniku. Znalezione problemy opisuje [OBS-06](docs/known-bugs.md#obs-06-accessibility-problems-on-several-pages).

Lighthouse jest pobierany przez `npx` w przypiętej wersji dopiero przy audycie, więc nie wydłuża instalacji projektu.

## Technologie

| Kategoria           | Narzędzie                                             | Rola w repozytorium                                                                                                                   |
| ------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Test runner         | Playwright Test                                       | Testy UI, API i frontendu na mockach, fixtures, równoległe workery, ponowienia, trace                                                 |
| Język               | TypeScript (tryb strict)                              | Typowane Page Objects, klienty API, fixtures i dane testowe                                                                           |
| Środowisko          | Node.js i npm                                         | Uruchamia testy; `package-lock.json` przypina wersje zależności                                                                       |
| Testowana aplikacja | Docker + Docker Compose                               | Uruchamia Rolnopol z przypiętego tagu obrazu                                                                                          |
| Linting             | ESLint + typescript-eslint + eslint-plugin-playwright | Analiza statyczna, w tym reguły Playwrighta, np. brak pominiętego `await` i sztywnych czekań                                          |
| Formatowanie        | Prettier                                              | Jeden styl kodu, stosowany automatycznie                                                                                              |
| Git hooks           | Husky + lint-staged                                   | Lint i formatowanie zmienionych plików, potem sprawdzenie typów, przed każdym commitem                                                |
| Konfiguracja        | dotenv + zod                                          | Wczytuje `.env` dla środowiska i od razu zgłasza błędne zmienne                                                                       |
| Raporty             | Reportery HTML i JUnit Playwrighta                    | Raport HTML dla ludzi, JUnit XML dla narzędzi CI; trace przy błędzie, a w testach UI także screenshot i video                         |
| Kontrakty API       | zod                                                   | Sprawdza schematy odpowiedzi API w testach                                                                                            |
| Dane testowe        | Faker                                                 | Unikalni użytkownicy i zasoby gospodarstwa dla każdego testu                                                                          |
| Wydajność           | k6                                                    | Mierzy przepustowość i opóźnienia, uruchamiany ręcznie                                                                                |
| Dostępność          | Lighthouse                                            | Audyt głównych stron, uruchamiany ręcznie                                                                                             |
| CI/CD               | GitHub Actions                                        | Lint, sprawdzenie typów i regresja przy każdym pull requeście i co noc, testy smoke przy każdym pushu do `main`; raport jako artefakt |

### Dlaczego te narzędzia

- **Playwright Test, a nie Cypress.** Jeden runner obsługuje testy UI i API. Ma wbudowane równoległe workery i pozwala otworzyć kilka kontekstów przeglądarki w jednym teście, czego wymaga scenariusz marketplace z dwoma użytkownikami. Mockowanie sieci zapewnia `page.route()`.
- **Docker, a nie lokalna kopia aplikacji.** Dzięki przypiętemu tagowi obrazu wszyscy testują tę samą wersję Rolnopol bez dodatkowej konfiguracji.
- **Własne fixtures, a nie hooki `beforeEach`.** Page Objects, klienty API i użytkownicy testowi są wstrzykiwani do testów, więc każdy test deklaruje tylko to, czego potrzebuje.
- **zod do konfiguracji i kontraktów.** Jedna biblioteka sprawdza zmienne środowiskowe przy starcie i odpowiedzi API w testach, w obu miejscach z czytelnymi błędami. Te same kontrakty określają typy zamockowanych odpowiedzi, a test API sprawdza je na prawdziwej aplikacji.
- **Faker, a nie statyczne dane.** Każdy test tworzy własne dane, więc testy są niezależne i mogą działać równolegle na współdzielonej bazie JSON.
- **ESLint + Prettier + Husky.** Problemy wychodzą przed commitem, a nie na review, a styl kodu nigdy nie jest tematem dyskusji.

## Struktura projektu

```
.
├── .github/workflows/       # workflow CI, wydajności i dostępności
├── src/
│   ├── config/              # sprawdzana konfiguracja środowiska, wspólne timeouty
│   ├── api/                 # klienty API i schematy zod
│   ├── pages/               # Page Objects i wspólne komponenty
│   ├── fixtures/            # własne fixtures Playwrighta
│   ├── steps/               # kroki API wspólne dla testów
│   ├── test-data/           # fabryki Faker i statyczne dane testowe
│   └── mocks/               # mocki sieci do testów frontendu
├── tests/
│   ├── api/                 # testy API (projekt Playwrighta: api)
│   └── ui/                  # testy UI, hybrydowe i na mockach (projekt: chromium)
├── performance/             # pomiar wydajności w k6
├── accessibility/           # audyt dostępności w Lighthouse
├── docs/                    # przypadki testowe i znane błędy
├── docker-compose.yml       # testowana aplikacja, przypięta wersja + healthcheck
├── playwright.config.ts     # projekty, reportery, timeouty, wspólne nagłówki
├── eslint.config.mjs        # konfiguracja ESLint (flat config)
├── tsconfig.json            # TypeScript strict + aliasy ścieżek (@api/*, @pages/*, …)
└── CLAUDE.md                # zasady współpracy z asystentem AI
```

## Założenia

- **Wyrocznią jest dokumentacja aplikacji.** Oczekiwane wyniki pochodzą z `/docs.html` i specyfikacji API. Gdy aplikacja działa inaczej, test zachowuje oczekiwanie z dokumentacji, a różnica trafia do [znanych błędów](docs/known-bugs.md).
- **Każdy test tworzy własnych użytkowników i dane** przez API. Konta demo aplikacji nigdy nie są zmieniane, więc testy można uruchamiać równolegle i wielokrotnie na tej samej instancji.
- **Aplikacja działa w lokalnym, jednorazowym kontenerze.** Testy nie sprzątają po sobie. Dane są przechowywane w kontenerze, więc usuwa je `npm run sut:down`.
- **Ruch testowy omija ogólny limit zapytań** dzięki wspólnemu tokenowi. To mechanizm, który aplikacja udostępnia na potrzeby monitoringu. Bez niego równoległe testy przekraczałyby 100 zapytań na 30 sekund.
- **Testy UI korzystają tylko z samej aplikacji.** Zapytania do innych hostów, np. do CDN z ikonami, są blokowane, więc wolny zewnętrzny serwis nie zepsuje przebiegu.

## Ograniczenia

- **Przeglądarki:** tylko Chromium w wersji desktopowej. Firefox, WebKit i ekrany mobilne można dodać jako kolejne projekty w konfiguracji Playwrighta. Układ stron na ekranie telefonu sprawdzono jednorazowo, poza testami automatycznymi, a problemy opisuje [OBS-05](docs/known-bugs.md#obs-05-some-pages-do-not-fit-on-a-phone-screen).
- **Pominięte moduły:** te za feature flagami (np. alerty, formularz kontaktowy i mapa) oraz role administratora, bo dokumentacja nie podaje konta administratora.
- **Dostępność:** [audyt w Lighthouse](#audyt-dostępności) pokazuje problemy, ale nie wymaga minimalnego wyniku. Obsługa klawiaturą i czytniki ekranu nie są testowane.
- **Pominięte rodzaje testów:** wizualne i bezpieczeństwa.
- **Wydajność:** [pomiar](#pomiar-wydajności) obejmuje tylko odczyty i nie ma progu szybkości, bo dokumentacja aplikacji nie podaje wymagań wydajnościowych.
- **Limit zapytań nie jest testowany,** bo ruch testowy go omija.
- **Błędy bez testu:** BUG-02 do BUG-05 są opisane, ale nie obejmuje ich żaden test automatyczny.
- **Jedno ponowienie w CI:** test, który przechodzi dopiero za drugim razem, nie przerywa przebiegu. Raport oznacza go jako „flaky” i warto wtedy zbadać przyczynę.

## Autor

Krzysztof Kościński. Korzystam z dwóch kont GitHub, [krzysztofkoscinski](https://github.com/krzysztofkoscinski) i [akudama-ghost](https://github.com/akudama-ghost), i oba występują w historii commitów. Commity z obu kont są w równym stopniu moją pracą, wykonaną we współpracy z Claude Code, co opisuje kolejna sekcja.

## Użycie AI

Framework powstał we współpracy z Claude Code, asystentem AI do programowania. Większość kodu i dokumentacji napisał asystent, pod kierunkiem właściciela repozytorium.

| Właściciel                                                | Asystent AI                                                    |
| --------------------------------------------------------- | -------------------------------------------------------------- |
| Wybrał zakres, pięć scenariuszy, narzędzia i architekturę | Poznał aplikację i jej dokumentację, proponował rozwiązania    |
| Ustalił zasady współpracy w [`CLAUDE.md`](CLAUDE.md)      | Pisał kod, testy i dokumentację według tych zasad              |
| Podważał wyniki, poprawiał błędy i zatwierdzał commity    | Uruchamiał testy i zgłaszał wyniki, także niepowodzenia        |
| Scalał każdy pull request                                 | Niczego nie wypychał, nie scalał ani nie publikował bez prośby |

Jak sprawdzano wyniki:

- **Testy były uruchamiane na prawdziwej aplikacji,** wielokrotnie i równolegle, a nie tylko oceniane na podstawie kodu.
- **Błędy zostały odtworzone na działającej aplikacji,** zanim trafiły na listę.
- **Asystent popełniał błędy, które zostały poprawione.** Na przykład początkowo nie odtworzył błędu z separatorem dziesiętnym (BUG-06), bo próbował tylko kropki. Właściciel wskazał przecinek i to potwierdziło błąd.

Commity tworzone z asystentem mają trailer `Co-Authored-By: Claude`.

## Zalecane rozszerzenia VS Code

Playwright Test for VS Code, ESLint, Prettier i EditorConfig. VS Code podpowie je automatycznie na podstawie [`.vscode/extensions.json`](.vscode/extensions.json).
