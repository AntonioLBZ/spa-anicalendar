---
status: Accepted
date: 2026-12-23
tags: [architecture, domain]
summary: 'Keep calendar rules independent of frameworks and connect external services through application ports.'
---

# ADR-0001: Ports and adapters

## Context

The personal calendar and seasonal views display the same kind of entry, but they get their data from different sources. Rules such as which entries belong in a personal calendar, what counts as filtered out, and how episodes are grouped by day must hold for every provider. They need to be testable with entries and dates, without rendering a page or making a request.

## Decision

- [`src/domain/`](../../src/domain/) holds normalized anime and user types and the calendar rules. It does not import the application, React, Next.js, or an adapter.
- [`src/application/`](../../src/application/) defines the interfaces to external services and builds application requests. It decides, for example, whether seasonal browsing includes currently airing titles from earlier seasons. It does not build provider-specific requests.
- [`src/composition/airing.ts`](../../src/composition/airing.ts) selects and connects implementations. Provider clients translate external data, and the React Query adapter owns fetching state and cache keys. Pages and features handle rendering and interaction.
- ESLint enforces these import boundaries, including the rule that presentation does not import a provider adapter directly.

## Consequences

- Tests can exercise calendar rules with a fixed date and normalized entries, and can exercise the assembled application at the HTTP boundary.
- A provider can change its request format or response shape without changing calendar rules. Provider roles and the current sources are defined in [ADR-0002](0002-provider-roles.md).
- This structure uses the existing Next.js application. A new layer is only useful where it separates a decision from the framework or service that implements it.

## Alternatives considered

- **A common provider interface and registry alone**: both help choose a list provider, but neither keeps seasonal policy out of an adapter or prevents one provider from importing another.
