# rolnopol-playwright-framework

**English** | [Polski](#wersja-polska)

> 🚧 **Work in progress.** The framework and this README are under active development. The status of each part is in [Project status](#project-status).

A test automation framework for **[Rolnopol](https://github.com/jaktestowac/rolnopol)**, a farm management web app, built with **Playwright** and **TypeScript**. It has 12 API tests today. UI end-to-end tests, hybrid API + UI scenarios and frontend tests on mocked data are planned.

Rolnopol (Express.js, JSON database, GUI + REST API) is a training app with deliberately seeded bugs. The framework tests it as a black box. The app runs from a pinned Docker image, so every run tests the same version (**v1.126.0**).

## Project status

| Area                                                                       | Status         |
| -------------------------------------------------------------------------- | -------------- |
| Project scaffold, strict TypeScript, ESLint, Prettier, Husky + lint-staged | ✅ Done        |
| Environment config (dotenv + zod) and Playwright projects / reporters      | ✅ Done        |
| App under test via Docker Compose with healthcheck                         | ✅ Done        |
| Smoke test (API healthcheck)                                               | ✅ Done        |
| API layer: clients, zod contracts, Faker factories, fixtures               | ✅ Done        |
| Scenario 4: marketplace rules (API)                                        | ✅ Done        |
| Scenarios 1–2: login and farm setup (UI, Page Object Model)                | 🔜 Next        |
| Scenario 3: marketplace sale between two users (API + UI)                  | 🔜 Planned     |
| Scenario 5: balance and transaction history (frontend on mocked data)      | 🔜 Planned     |
| GitHub Actions CI with HTML report artifact                                | 🔜 Planned     |
| [Documentation of bugs](docs/known-bugs.md) found in the app               | 🚧 In progress |

## Documentation

- [Test cases](docs/test-cases.md): every automated test case, with its steps and expected results.
- [Known bugs](docs/known-bugs.md): where the app deviates from its documentation, and which tests cover it.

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

# 2. Install the browser for UI tests (optional for now: there are only API tests)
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

| Script                                     | What it does                                                                                    |
| ------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| `npm test`                                 | Run all tests                                                                                   |
| `npm run test:api`                         | API tests only (`api` project)                                                                  |
| `npm run test:ui`                          | UI tests only (`chromium` project). Ends with "No tests found" until the first UI test is added |
| `npm run test:smoke`                       | Tests tagged `@smoke`                                                                           |
| `npm run test:headed`                      | Run with a visible browser (no effect on API tests)                                             |
| `npm run test:ui-mode`                     | Open Playwright UI mode                                                                         |
| `npm run report`                           | Open the last HTML report                                                                       |
| `npm run sut:up` / `sut:down` / `sut:logs` | Start, stop or follow the logs of the app under test                                            |
| `npm run lint` / `lint:fix`                | ESLint                                                                                          |
| `npm run format` / `format:check`          | Prettier                                                                                        |
| `npm run typecheck`                        | TypeScript type check                                                                           |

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

## Tech stack

| Category       | Tool                                                  | Purpose in this repo                                                                                    | Status |
| -------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ------ |
| Test runner    | Playwright Test                                       | API tests, fixtures, parallel workers, retries, tracing; UI and mocked-frontend tests are planned       | ✅     |
| Language       | TypeScript (strict mode)                              | Type-safe API clients, fixtures and test data                                                           | ✅     |
| Runtime        | Node.js and npm                                       | Runs the tests; `package-lock.json` pins dependency versions                                            | ✅     |
| App under test | Docker + Docker Compose                               | Starts Rolnopol from a pinned image tag                                                                 | ✅     |
| Linting        | ESLint + typescript-eslint + eslint-plugin-playwright | Static analysis, including Playwright rules such as no missing `await` and no hard waits                | ✅     |
| Formatting     | Prettier                                              | One code style, applied automatically                                                                   | ✅     |
| Git hooks      | Husky + lint-staged                                   | Lint and format staged files, then type check, before each commit                                       | ✅     |
| Configuration  | dotenv + zod                                          | Loads `.env` per environment and fails fast on invalid variables                                        | ✅     |
| Reporting      | Playwright HTML + JUnit reporters                     | HTML report for people, JUnit XML for CI tools; trace on failure, plus screenshot and video in UI tests | ✅     |
| API contracts  | zod                                                   | Validates API response schemas in tests                                                                 | ✅     |
| Test data      | Faker                                                 | Unique users and farm resources for each test                                                           | ✅     |
| CI/CD          | GitHub Actions                                        | Lint, type check and tests on every push and pull request; report uploaded as an artifact               | 🔜     |

### Why these tools

- **Playwright Test, not Cypress.** One runner covers both UI and API tests. It has built-in parallel workers and can open several browser contexts in one test, which the planned two-user marketplace scenario needs. Its `page.route()` will handle network mocking.
- **Docker, not a local clone of the app.** With a pinned image tag, everyone tests the same Rolnopol version with no extra setup.
- **Custom fixtures, not `beforeEach` hooks.** API clients and test users are injected into tests, so each test declares only what it needs. Page Objects will work the same way.
- **zod for config and contracts.** One library checks both environment variables at startup and API responses in tests, with readable errors in both places.
- **Faker, not static fixtures.** Each test creates its own data, so tests stay independent and can run in parallel against the shared JSON database.
- **ESLint + Prettier + Husky.** Problems are caught before a commit, not in review, and code style is never up for discussion.

## Project structure

```
.
├── src/
│   ├── config/env.ts        # validated environment config
│   ├── api/                 # API clients and zod schemas
│   ├── pages/               # 🔜 Page Objects
│   ├── fixtures/            # custom Playwright fixtures
│   ├── test-data/           # Faker factories and static test data
│   └── mocks/               # 🔜 network mock payloads
├── tests/
│   ├── api/                 # API tests (Playwright project: api)
│   └── ui/                  # 🔜 UI, hybrid and mocked tests (project: chromium)
├── docs/                    # test cases and known bugs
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

---

<a id="wersja-polska"></a>

# rolnopol-playwright-framework (wersja polska)

[English](#rolnopol-playwright-framework) | **Polski**

> 🚧 **Projekt w budowie.** Framework i ten README są w trakcie tworzenia. Stan każdej części opisuje sekcja [Status projektu](#status-projektu).

Framework do automatyzacji testów aplikacji **[Rolnopol](https://github.com/jaktestowac/rolnopol)** do zarządzania gospodarstwem rolnym, zbudowany na **Playwright** i **TypeScript**. Obecnie zawiera 12 testów API. Testy UI end-to-end, scenariusze hybrydowe API + UI oraz testy frontendu na zamockowanych danych są zaplanowane.

Rolnopol (Express.js, baza JSON, GUI + REST API) to aplikacja szkoleniowa z celowo wprowadzonymi błędami. Framework testuje ją jako czarną skrzynkę. Aplikacja działa z obrazu Dockera o przypiętej wersji, więc każde uruchomienie testuje tę samą wersję (**v1.126.0**).

## Status projektu

| Obszar                                                                         | Status         |
| ------------------------------------------------------------------------------ | -------------- |
| Szkielet projektu, TypeScript strict, ESLint, Prettier, Husky + lint-staged    | ✅ Gotowe      |
| Konfiguracja środowisk (dotenv + zod) oraz projekty i reportery Playwrighta    | ✅ Gotowe      |
| Aplikacja testowana uruchamiana przez Docker Compose z healthcheckiem          | ✅ Gotowe      |
| Test smoke (healthcheck API)                                                   | ✅ Gotowe      |
| Warstwa API: klienty, kontrakty zod, fabryki Faker, fixtures                   | ✅ Gotowe      |
| Scenariusz 4: reguły marketplace (API)                                         | ✅ Gotowe      |
| Scenariusze 1–2: logowanie i konfiguracja gospodarstwa (UI, Page Object Model) | 🔜 Następne    |
| Scenariusz 3: sprzedaż na marketplace między dwoma użytkownikami (API + UI)    | 🔜 Zaplanowane |
| Scenariusz 5: saldo i historia transakcji (frontend na mockach)                | 🔜 Zaplanowane |
| CI w GitHub Actions z raportem HTML jako artefaktem                            | 🔜 Zaplanowane |
| [Opis błędów](docs/known-bugs.md) znalezionych w aplikacji                     | 🚧 W trakcie   |

## Dokumentacja

Oba dokumenty są po angielsku.

- [Przypadki testowe](docs/test-cases.md): wszystkie zautomatyzowane przypadki z krokami i oczekiwanymi wynikami.
- [Znane błędy](docs/known-bugs.md): miejsca, w których aplikacja odbiega od swojej dokumentacji, i testy, które je obejmują.

## Szybki start

### Wymagania

| Narzędzie               | Wersja                               | Sprawdzenie              |
| ----------------------- | ------------------------------------ | ------------------------ |
| Node.js                 | 22 lub nowszy (`.nvmrc` przypina 24) | `node -v`                |
| Docker z Docker Compose | Aktualna stabilna wersja             | `docker compose version` |
| Git                     | Dowolna aktualna wersja              | `git --version`          |

### Uruchomienie

```bash
# 1. Sklonuj repozytorium i zainstaluj zależności
git clone https://github.com/krzysztofkoscinski/rolnopol_testing.git
cd rolnopol_testing
npm ci

# 2. Zainstaluj przeglądarkę dla testów UI (na razie opcjonalne: są tylko testy API)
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

### Skrypty npm

| Skrypt                                     | Co robi                                                                                                      |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| `npm test`                                 | Uruchamia wszystkie testy                                                                                    |
| `npm run test:api`                         | Tylko testy API (projekt `api`)                                                                              |
| `npm run test:ui`                          | Tylko testy UI (projekt `chromium`). Do czasu dodania pierwszego testu UI kończy się błędem „No tests found” |
| `npm run test:smoke`                       | Testy z tagiem `@smoke`                                                                                      |
| `npm run test:headed`                      | Uruchomienie z widoczną przeglądarką (bez wpływu na testy API)                                               |
| `npm run test:ui-mode`                     | Otwiera tryb UI Playwrighta                                                                                  |
| `npm run report`                           | Otwiera ostatni raport HTML                                                                                  |
| `npm run sut:up` / `sut:down` / `sut:logs` | Start, zatrzymanie lub podgląd logów testowanej aplikacji                                                    |
| `npm run lint` / `lint:fix`                | ESLint                                                                                                       |
| `npm run format` / `format:check`          | Prettier                                                                                                     |
| `npm run typecheck`                        | Sprawdzenie typów TypeScript                                                                                 |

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

## Technologie

| Kategoria           | Narzędzie                                             | Rola w repozytorium                                                                                           | Status |
| ------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ------ |
| Test runner         | Playwright Test                                       | Testy API, fixtures, równoległe workery, ponowienia, trace; testy UI i frontendu na mockach są zaplanowane    | ✅     |
| Język               | TypeScript (tryb strict)                              | Typowane klienty API, fixtures i dane testowe                                                                 | ✅     |
| Środowisko          | Node.js i npm                                         | Uruchamia testy; `package-lock.json` przypina wersje zależności                                               | ✅     |
| Testowana aplikacja | Docker + Docker Compose                               | Uruchamia Rolnopol z przypiętego tagu obrazu                                                                  | ✅     |
| Linting             | ESLint + typescript-eslint + eslint-plugin-playwright | Analiza statyczna, w tym reguły Playwrighta, np. brak pominiętego `await` i sztywnych czekań                  | ✅     |
| Formatowanie        | Prettier                                              | Jeden styl kodu, stosowany automatycznie                                                                      | ✅     |
| Git hooks           | Husky + lint-staged                                   | Lint i formatowanie zmienionych plików, potem sprawdzenie typów, przed każdym commitem                        | ✅     |
| Konfiguracja        | dotenv + zod                                          | Wczytuje `.env` dla środowiska i od razu zgłasza błędne zmienne                                               | ✅     |
| Raporty             | Reportery HTML i JUnit Playwrighta                    | Raport HTML dla ludzi, JUnit XML dla narzędzi CI; trace przy błędzie, a w testach UI także screenshot i video | ✅     |
| Kontrakty API       | zod                                                   | Sprawdza schematy odpowiedzi API w testach                                                                    | ✅     |
| Dane testowe        | Faker                                                 | Unikalni użytkownicy i zasoby gospodarstwa dla każdego testu                                                  | ✅     |
| CI/CD               | GitHub Actions                                        | Lint, sprawdzenie typów i testy przy każdym pushu i pull requeście; raport jako artefakt                      | 🔜     |

### Dlaczego te narzędzia

- **Playwright Test, a nie Cypress.** Jeden runner obsługuje testy UI i API. Ma wbudowane równoległe workery i pozwala otworzyć kilka kontekstów przeglądarki w jednym teście, czego wymaga zaplanowany scenariusz marketplace z dwoma użytkownikami. Mockowanie sieci zapewni `page.route()`.
- **Docker, a nie lokalna kopia aplikacji.** Dzięki przypiętemu tagowi obrazu wszyscy testują tę samą wersję Rolnopol bez dodatkowej konfiguracji.
- **Własne fixtures, a nie hooki `beforeEach`.** Klienty API i użytkownicy testowi są wstrzykiwani do testów, więc każdy test deklaruje tylko to, czego potrzebuje. Tak samo będą działać Page Objects.
- **zod do konfiguracji i kontraktów.** Jedna biblioteka sprawdza zmienne środowiskowe przy starcie i odpowiedzi API w testach, w obu miejscach z czytelnymi błędami.
- **Faker, a nie statyczne dane.** Każdy test tworzy własne dane, więc testy są niezależne i mogą działać równolegle na współdzielonej bazie JSON.
- **ESLint + Prettier + Husky.** Problemy wychodzą przed commitem, a nie na review, a styl kodu nigdy nie jest tematem dyskusji.

## Struktura projektu

```
.
├── src/
│   ├── config/env.ts        # sprawdzana konfiguracja środowiska
│   ├── api/                 # klienty API i schematy zod
│   ├── pages/               # 🔜 Page Objects
│   ├── fixtures/            # własne fixtures Playwrighta
│   ├── test-data/           # fabryki Faker i statyczne dane testowe
│   └── mocks/               # 🔜 payloady do mockowania sieci
├── tests/
│   ├── api/                 # testy API (projekt Playwrighta: api)
│   └── ui/                  # 🔜 testy UI, hybrydowe i na mockach (projekt: chromium)
├── docs/                    # przypadki testowe i znane błędy
├── docker-compose.yml       # testowana aplikacja, przypięta wersja + healthcheck
├── playwright.config.ts     # projekty, reportery, timeouty, wspólne nagłówki
├── eslint.config.mjs        # konfiguracja ESLint (flat config)
├── tsconfig.json            # TypeScript strict + aliasy ścieżek (@api/*, @pages/*, …)
└── CLAUDE.md                # zasady współpracy z asystentem AI
```

## Użycie AI

Framework powstaje z pomocą Claude Code (asystenta AI do programowania). Zasady tej współpracy, w tym role, sposób pracy z gitem i zasady testowania, są opisane w [`CLAUDE.md`](CLAUDE.md). Commity tworzone z pomocą AI mają trailer `Co-Authored-By: Claude`. Każdą zmianę przegląda i zatwierdza właściciel repozytorium. Pełniejszy opis pojawi się po ukończeniu projektu.

## Zalecane rozszerzenia VS Code

Playwright Test for VS Code, ESLint, Prettier i EditorConfig. VS Code podpowie je automatycznie na podstawie [`.vscode/extensions.json`](.vscode/extensions.json).
