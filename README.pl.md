# rolnopol-playwright-framework

[English](README.md) | **Polski**

[![CI](https://github.com/krzysztofkoscinski/rolnopol_testing/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/krzysztofkoscinski/rolnopol_testing/actions/workflows/ci.yml)

Framework do automatyzacji testów aplikacji **[Rolnopol](https://github.com/jaktestowac/rolnopol)** do zarządzania gospodarstwem rolnym, zbudowany na **Playwright** i **TypeScript**. Zawiera 15 testów API i 19 testów UI. Wśród testów UI są scenariusze hybrydowe, które przygotowują dane i sprawdzają wyniki przez API, oraz testy frontendu na zamockowanych danych.

Rolnopol (Express.js, baza JSON, GUI + REST API) to aplikacja szkoleniowa z celowo wprowadzonymi błędami. Framework testuje ją jako czarną skrzynkę. Aplikacja działa z obrazu Dockera o przypiętej wersji, więc każde uruchomienie, lokalne czy w CI, testuje tę samą wersję (**v1.126.0**).

## Co jest testowane

| Scenariusz                     | Sposób testowania                                                                                | Przypadki       |
| ------------------------------ | ------------------------------------------------------------------------------------------------ | --------------- |
| 1. Logowanie i sesja           | UI, także przypadki negatywne                                                                    | AUTH-01–AUTH-06 |
| 2. Konfiguracja gospodarstwa   | UI, użytkownik i dane przygotowane przez API                                                     | FARM-01–FARM-03 |
| 3. Sprzedaż na marketplace     | Test hybrydowy: użytkownicy i pieniądze przez API, transakcja dwóch użytkowników w przeglądarce  | SALE-01–SALE-02 |
| 4. Reguły marketplace          | API, testy parametryzowane: brak debetu, dostępność ofert, jednoczesne zakupy, przypisane zasoby | MKT-01–MKT-13   |
| 5. Saldo i historia transakcji | Frontend na mockach oraz test API, który sprawdza kontrakt mocków na prawdziwej aplikacji        | FIN-01–FIN-08   |
| 6. Powracający rolnik          | UI, na istniejącym koncie demo: wyszukiwanie na długiej liście, edycja pola                      | FARM-04         |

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
- **zod do konfiguracji i kontraktów.** Jedna biblioteka sprawdza zmienne środowiskowe przy starcie i odpowiedzi API w testach, w obu miejscach z czytelnymi błędami. Te same kontrakty określają typy zamockowanych odpowiedzi, a test API sprawdza je na prawdziwej aplikacji.
- **Faker, a nie statyczne dane.** Każdy test tworzy własne dane, więc testy są niezależne i mogą działać równolegle na współdzielonej bazie JSON.
- **ESLint + Prettier + Husky.** Problemy wychodzą przed commitem, a nie na review, a styl kodu nigdy nie jest tematem dyskusji.

## Architektura

Każda warstwa ma jedno zadanie. Testy opisują scenariusze biznesowe i zawierają asercje. To, jak kliknąć, wysłać zapytanie albo utworzyć użytkownika, jest ukryte w warstwach poniżej.

```mermaid
flowchart TD
    tests["tests/<br/>scenariusze i asercje"] --> fixtures["src/fixtures<br/>przygotowują wszystko, czego potrzebuje test"]
    tests --> steps["src/steps<br/>kroki API wspólne dla testów"]
    fixtures --> pages["src/pages<br/>Page Objects: lokatory i akcje"]
    fixtures --> api["src/api<br/>klienty API i kontrakty zod"]
    fixtures --> mocks["src/mocks<br/>mocki sieci"]
    fixtures --> data["src/test-data<br/>fabryki Faker"]
    tests --> data
    steps --> data
    mocks -- "typy z tych samych kontraktów" --> api
    api --> config["src/config<br/>sprawdzana konfiguracja"]
```

### Najważniejsze decyzje

| Decyzja                                                           | Dlaczego                                                                                                                      | Koszt                                                                 |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| **Testy rejestrują własnych użytkowników**                        | Testy nie zależą od siebie, więc mogą działać równolegle i w dowolnej kolejności                                              | Rejestracja trwa około 3 s na użytkownika                             |
| **Dane testowe powstają przez API**                               | Testy UI poświęcają czas tylko na to, co sprawdzają, a zmiana formularza nie psuje przygotowania danych                       | Trzeba utrzymywać także klienty API                                   |
| **Fixtures dostarczają Page Objects, użytkowników i klienty API** | Test wymienia to, czego potrzebuje, i dostaje tylko to. Hooki służą jedynie do kroku wspólnego dla całej grupy, np. logowania | Nowa osoba musi się nauczyć, skąd co pochodzi                         |
| **Page Objects nie zawierają asercji**                            | Ta sama strona służy w testach pozytywnych i negatywnych, a oczekiwany wynik widać w teście                                   | Testy są trochę dłuższe                                               |
| **Klienty API zwracają status i treść, zamiast rzucać błąd**      | Testy negatywne mogą sprawdzać odrzucone zapytania. `data()` sprawdza kontrakt, gdy test potrzebuje treści                    | Test musi wywołać `data()`, żeby zauważyć nieudany krok przygotowania |
| **Mocki używają tych samych kontraktów co testy API**             | FIN-01 sprawdza te kontrakty na prawdziwej aplikacji, więc nieaktualne mocki wychodzą na jaw                                  | Kontrakty obejmują tylko endpointy używane w testach                  |
| **Znane błędy mają oznaczenie `test.fail()`**                     | Przebieg jest zielony, oczekiwanie pozostaje poprawne, a naprawa w aplikacji zostaje zauważona                                | Po naprawie trzeba usunąć oznaczenie                                  |

### Jak dodać test

1. **Wybierz poziom.** Reguły biznesowe trafiają do `tests/api`, a ścieżki użytkownika do `tests/ui`. Mocków użyj do stanów, które trudno uzyskać z prawdziwej aplikacji, np. błędów serwera.
2. **Weź potrzebne rzeczy z fixtures:** `createUser` lub `user` dla kont, `loginAs` dla zalogowanej przeglądarki i Page Objects po nazwie.
3. **Brakujące elementy dodaj we właściwej warstwie:** nową stronę w `src/pages` z fixture w `ui.fixture.ts`, a nowy endpoint jako metodę klienta ze schematem zod w `src/api`.
4. **Nadaj testowi kolejne wolne ID** i opisz go w [przypadkach testowych](docs/test-cases.md). Tag `@smoke` dodaj tylko wtedy, gdy test obejmuje kluczową funkcję, której nie ma jeszcze w zestawie smoke.

Nowa przeglądarka to kolejny projekt w `playwright.config.ts`. Nowe środowisko wymaga pliku `.env.<TEST_ENV>` i dopisania jego nazwy do listy w `src/config/env.ts`.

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
- **Testy tworzą własnych użytkowników i dane** przez API, więc można je uruchamiać równolegle i wielokrotnie na tej samej instancji. Jedyny wyjątek to FARM-04, który edytuje pole konta demo, a potem przywraca jego wartości. Nie może działać w kilku kopiach naraz, np. z `--repeat-each` na wielu workerach.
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
