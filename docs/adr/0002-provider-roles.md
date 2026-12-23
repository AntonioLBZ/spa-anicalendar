---
status: Accepted
date: 2026-12-23
tags: [architecture, providers, airing]
summary: 'Personal lists, the seasonal catalogue, and airing lookups are separate roles wired together in composition.'
---

# ADR-0002: Separate personal lists, the seasonal catalogue and airing lookups

## Context

A person's profile and watchlist come from the provider they use. That provider may not supply the next episode's date. Browsing the current or next season does not require a personal list. Treating all three as one provider makes changing the source of one operation affect the other two.

## Decision

- [`UserListProvider`](../../src/application/airing/ports.ts) loads a profile and personal list. AniList, Kitsu and MyAnimeList are separate adapters. `NEXT_PUBLIC_ENABLED_PROVIDERS` controls which personal providers can be selected and defaults to AniList. Profile and list query caches are scoped by provider and username.
- `SeasonalCatalog` serves anonymous browsing, regardless of the personal provider setting. The application chooses the status and season constraints; AniList implements the catalogue query.
- `AiringLookup` supplements lists that need schedule data. AniList's own adapter uses the schedule in its list response. Composition injects the AniList lookup into MyAnimeList and Kitsu. MyAnimeList looks up by MAL ID; Kitsu uses a MAL mapping when present and falls back to an AniList mapping when the MAL mapping is absent. A lookup failure propagates as a list error; it does not turn a failed request into an empty schedule.
- Browser requests to MyAnimeList go through `/api/mal/*`. The upstream credential stays on the server and those routes keep their BotID checks.

## Consequences

- Changing the source of airing data or the seasonal catalogue does not require changing how users' lists are fetched. Contracts and wiring live at the boundaries defined in [ADR-0001](0001-ports-and-adapters.md).
- A successful list fetch from Kitsu or MyAnimeList can still fail while enriching it if AniList is unavailable. Some titles have no usable external mapping or no published date, so the calendar cannot infer a schedule for them.

## Alternatives considered

- **One provider contract for every operation**: it implies that every personal provider offers a seasonal catalogue and schedule data. It would also tie anonymous browsing to a setting about personal lists.
- **Import AniList from the other adapters**: it works with the current source, but makes that choice part of Kitsu and MyAnimeList instead of something composition can replace or a test can supply.
