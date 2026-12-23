# Anicalendar

## Workflow

- Land changes directly on `main`. Open a pull request only when the owner explicitly asks for one.
- Release only when the owner asks. Bump `package.json` in a `chore: release X.Y.Z` commit; leave the version alone for ordinary work. On `main`, CI deploys only if the version has no GitHub Release, then creates the release after deployment. `vercel.json` disables Vercel's Git deploys from `main`.

## Commands

- One root package. CI uses Node 24, the pnpm version pinned in `package.json`, and `pnpm install --frozen-lockfile`. `pnpm-lock.yaml` has separate YAML documents for pnpm itself and the app.
- `pnpm exec next dev` starts the app without the `predev` Vercel environment pull. Use `.env.local` for local overrides.
- CI runs `pnpm format:check`, `pnpm types:check`, `pnpm lint`, `pnpm test`, then `pnpm build`. Husky pre-commit only type-checks and runs `lint-staged`. The build downloads the Google fonts declared in `src/lib/fonts.ts`; `pnpm exec next typegen` regenerates ignored route types without a full build.

## App wiring

- `src/app/layout.tsx` passes children through. `src/app/[locale]/layout.tsx` owns the document shell; `src/app/providers.tsx` supplies the themed body and shared query client. Use `@/lib/i18n/navigation` for locale-aware links and routing. Add message keys to all four files in `src/assets/locales/`; a parity test checks them.
- `src/domain/` owns calendar rules and normalized anime models. `src/application/airing/ports.ts` defines the personal list, seasonal catalogue and schedule lookup contracts. `src/composition/airing.ts` connects AniList, Kitsu and MyAnimeList to those contracts; presentation queries go through `src/adapters/react-query/`. The provider allowlist is `NEXT_PUBLIC_ENABLED_PROVIDERS` and defaults to AniList only. AniList supplies the seasonal catalogue and enriches lists from Kitsu and MyAnimeList.
- MyAnimeList goes through `src/app/api/mal/`; `MAL_CLIENT_ID` stays server-side. Keep those routes behind BotID (`src/instrumentation-client.ts` plus server checks) and outside locale routing (`src/proxy.ts`).
- Keep persisted keys prefixed `anicalendar-`: `src/adapters/storage/site-migration.ts` transfers only those keys before hydration. Preserve hidden-entry scopes: provider and user for personal lists, season and year for anonymous lists.
- ESLint enforces inward dependencies: the domain and application cannot import framework or adapter code, provider adapters cannot import one another, and presentation cannot import a provider directly. Shared components, lib and contexts cannot import app or feature code; features cannot import from `src/app/`. CSS uses tokens from `src/assets/themes.css`; Stylelint requires BEM class names, alphabetical properties, and no `!important`.

## Architecture decision records

- The accepted architecture decisions are in [`docs/adr/`](docs/adr/).
- Keep one Markdown ADR per topic in `docs/adr/`: `NNNN-slug.md`, headed `# ADR-NNNN: Title`. Include `status` (`Proposed`, `Accepted`, or `Rejected`), `date` (`YYYY-MM-DD` of last edit), `tags`, and a one-line `summary` in the front matter. Write self-contained Context, Decision, and Consequences, with Alternatives considered when useful.
- When a documented decision changes, read its ADR and edit it in place: state what applies now, update its date, and explain why it changed. Use a new ADR for a new topic.

## Code and tests

- Keep code comments brief and explanatory: document constraints or non-obvious intent; skip obvious definitions, restatements, and excuses. No comments in tests or test setup; use descriptive test and fixture names.
- Every test must exercise real project code and catch a concrete regression. Use mocks to set up scenarios; assert on their calls only when the interaction itself matters. Don't write tests that just check that a mock receives or returns the values supplied by the test.
- Tests live in `test/` beside the code. Run one with `pnpm test src/domain/airing/test/calendar.test.ts -t 'ranks by time of day'`; omit `-t` for the whole file. Quote paths containing `[locale]` or other route segments in brackets.
- Vitest uses jsdom with `globals: false`. Use `IntlTestWrapper` for localized renders. For persistence tests, stub `localStorage` with `MemoryStorage` and seed it before rendering. Both helpers live in `src/lib/test/`.
