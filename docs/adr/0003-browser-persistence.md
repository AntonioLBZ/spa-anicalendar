---
status: Accepted
date: 2026-12-23
tags: [architecture, storage, privacy]
summary: 'Keep preferences and hidden entries in a browser storage adapter and preserve existing keys and scopes.'
---

# ADR-0003: Browser persistence and hidden-entry scopes

## Context

Settings, filters and hidden entries already live on the device. Changing the code that reads them must not reset earlier choices or mix hidden IDs from unrelated calendars. Browser storage can also be unavailable, including during server rendering or when a write is blocked.

## Decision

- The persisted store takes a [`KeyValueStorage`](../../src/application/storage.ts) interface. The browser adapter binds it to `localStorage`; React subscribes to snapshots of the store. A failed storage write leaves the updated value in memory for the session.
- Keep the existing `anicalendar-` keys and compatible JSON shapes. Settings and filters merge saved values with defaults so newer settings have values even when an older record does not contain them.
- Persist hidden entries under `anicalendar-hidden-entries:<scope>`. Personal scopes use `<provider>:<username>`. Anonymous scopes use `seasonal:<season>:<year>`, even when the current catalogue includes titles from earlier seasons. These scopes are independent of the cache for fetched anime data.
- The existing handoff to the canonical domain transfers only `anicalendar-` keys in the URL fragment. It imports before hydration, keeps values already present on the destination, and removes the fragment after processing it.

## Consequences

- Moving persistence behind an adapter does not require migrating existing records. Storage tests can supply an in-memory implementation instead of relying on the browser global.
- Hiding a title on one personal list does not hide the same numerical ID on another provider or user's list. Anonymous choices apply to the same season and year when that season moves from the next-season view to the current view.
- Preferences stay in the browser. The adapter does not introduce a user account, a server-side preference store, or cross-device sync.
