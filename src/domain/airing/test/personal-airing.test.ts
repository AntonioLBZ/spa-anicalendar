import { describe, expect, it } from 'vitest';

import { buildRequestedStatuses, selectPersonalAiring } from '../personal-airing';

import type { AnimeEntry } from '@/domain/anime';

describe('personal airing', () => {
    const now = new Date(2026, 11, 15);
    const currentSeason = 'WINTER';
    const currentSeasonYear = 2027;
    const otherSeasonYear = 2022;
    const noFilters = { formats: [], onlyNewSeason: false };
    const newSeasonOnly = { formats: [], onlyNewSeason: true };

    const createEntry = (overrides: Partial<AnimeEntry> = {}): AnimeEntry => ({
        id: 1,
        mediaId: 1,
        title: 'Test Anime',
        coverImageUrl: '',
        status: 'RELEASING',
        siteUrl: 'https://example.com',
        endDate: {},
        isAdult: false,
        genres: [],
        ...overrides,
    });

    describe('buildRequestedStatuses', () => {
        it('returns WATCHING when watching is true and planning is false', () => {
            const result = buildRequestedStatuses({ watching: true, planning: false });
            expect(result).toEqual(['WATCHING']);
        });

        it('returns PLANNING when planning is true and watching is false', () => {
            const result = buildRequestedStatuses({ watching: false, planning: true });
            expect(result).toEqual(['PLANNING']);
        });

        it('returns both when both watching and planning are true', () => {
            const result = buildRequestedStatuses({ watching: true, planning: true });
            expect(result).toContain('WATCHING');
            expect(result).toContain('PLANNING');
            expect(result).toHaveLength(2);
        });

        it('falls back to WATCHING when neither watching nor planning is selected', () => {
            const result = buildRequestedStatuses({ watching: false, planning: false });
            expect(result).toEqual(['WATCHING']);
        });
    });

    describe('selectPersonalAiring', () => {
        describe('format filtering', () => {
            it('includes all entries when no format filter is active', () => {
                const entries = [
                    createEntry({ listStatus: 'WATCHING', format: 'TV' }),
                    createEntry({ listStatus: 'WATCHING', format: 'MOVIE' }),
                    createEntry({ listStatus: 'WATCHING', format: undefined }),
                ];

                const { entries: filtered } = selectPersonalAiring(entries, noFilters, now);

                expect(filtered).toHaveLength(3);
            });

            it('includes only matching entries when a format filter is active', () => {
                const entries = [
                    createEntry({ listStatus: 'WATCHING', format: 'TV' }),
                    createEntry({ listStatus: 'WATCHING', format: 'MOVIE' }),
                    createEntry({ listStatus: 'WATCHING', format: 'TV' }),
                    createEntry({ listStatus: 'WATCHING', format: undefined }),
                ];

                const { entries: filtered } = selectPersonalAiring(
                    entries,
                    { formats: ['TV'], onlyNewSeason: false },
                    now
                );

                expect(filtered).toHaveLength(2);
                expect(filtered.every((e) => e.format === 'TV')).toBe(true);
            });

            it('excludes entries with undefined format when a filter is active, even watching-sourced ones', () => {
                const entries = [
                    createEntry({ listStatus: 'WATCHING', format: 'TV' }),
                    createEntry({ listStatus: 'WATCHING', format: undefined }),
                    createEntry({ listStatus: 'WATCHING', format: 'MOVIE' }),
                ];

                const { entries: filtered } = selectPersonalAiring(
                    entries,
                    { formats: ['TV', 'MOVIE'], onlyNewSeason: false },
                    now
                );

                expect(filtered).toHaveLength(2);
                expect(filtered.every((e) => e.format !== undefined)).toBe(true);
            });
        });

        it('counts only entries hidden by the format or new-season filters', () => {
            const visible = createEntry({ id: 1, format: 'TV', season: currentSeason, seasonYear: currentSeasonYear });
            const otherFormat = createEntry({ id: 2, format: 'MOVIE' });
            const earlierRelease = createEntry({ id: 3, format: 'TV', season: 'FALL', seasonYear: 2026 });
            const outsideCalendar = createEntry({
                id: 4,
                format: 'TV',
                listStatus: 'PLANNING',
                status: 'NOT_YET_RELEASED',
                season: 'SPRING',
                seasonYear: 2027,
            });

            const result = selectPersonalAiring(
                [visible, otherFormat, earlierRelease, outsideCalendar],
                { formats: ['TV'], onlyNewSeason: true },
                now
            );

            expect(result).toEqual({ entries: [visible], filteredOutCount: 2 });
        });

        describe('watching-sourced entries: kept regardless of media status (bug regression coverage)', () => {
            it('keeps a watching-sourced RELEASING entry', () => {
                const entry = createEntry({ listStatus: 'WATCHING', status: 'RELEASING' });
                const { entries: filtered } = selectPersonalAiring([entry], noFilters, now);
                expect(filtered).toContainEqual(entry);
            });

            it('keeps a watching-sourced FINISHED entry even when it finished long ago (the reported JoJo/Iruma bug)', () => {
                const entry = createEntry({
                    listStatus: 'WATCHING',
                    status: 'FINISHED',
                    endDate: { year: otherSeasonYear, month: 3, day: 20 },
                    season: 'WINTER',
                    seasonYear: otherSeasonYear,
                });
                const { entries: filtered } = selectPersonalAiring([entry], noFilters, now);
                expect(filtered).toContainEqual(entry);
            });

            it('keeps a watching-sourced HIATUS entry', () => {
                const entry = createEntry({ listStatus: 'WATCHING', status: 'HIATUS' });
                const { entries: filtered } = selectPersonalAiring([entry], noFilters, now);
                expect(filtered).toContainEqual(entry);
            });

            it('keeps a watching-sourced CANCELLED entry', () => {
                const entry = createEntry({ listStatus: 'WATCHING', status: 'CANCELLED' });
                const { entries: filtered } = selectPersonalAiring([entry], noFilters, now);
                expect(filtered).toContainEqual(entry);
            });

            it('keeps a watching-sourced NOT_YET_RELEASED entry regardless of season', () => {
                const entry = createEntry({
                    listStatus: 'WATCHING',
                    status: 'NOT_YET_RELEASED',
                    season: 'WINTER',
                    seasonYear: otherSeasonYear,
                });
                const { entries: filtered } = selectPersonalAiring([entry], noFilters, now);
                expect(filtered).toContainEqual(entry);
            });
        });

        describe('planning-sourced entries: only shown when there is something to display', () => {
            it('keeps a planning-sourced RELEASING entry', () => {
                const entry = createEntry({ listStatus: 'PLANNING', status: 'RELEASING' });
                const { entries: filtered } = selectPersonalAiring([entry], noFilters, now);
                expect(filtered).toContainEqual(entry);
            });

            it('keeps a planning-sourced FINISHED entry that finished in the current season', () => {
                const entry = createEntry({
                    listStatus: 'PLANNING',
                    status: 'FINISHED',
                    endDate: { year: 2026, month: 12, day: 10 },
                });
                const { entries: filtered } = selectPersonalAiring([entry], noFilters, now);
                expect(filtered).toContainEqual(entry);
            });

            it('excludes a planning-sourced FINISHED entry that finished long ago', () => {
                const entry = createEntry({
                    listStatus: 'PLANNING',
                    status: 'FINISHED',
                    endDate: { year: otherSeasonYear, month: 3, day: 20 },
                    season: 'WINTER',
                    seasonYear: otherSeasonYear,
                });
                const { entries: filtered } = selectPersonalAiring([entry], noFilters, now);
                expect(filtered).not.toContainEqual(entry);
            });

            it('keeps a planning-sourced NOT_YET_RELEASED entry that premieres this season', () => {
                const entry = createEntry({
                    listStatus: 'PLANNING',
                    status: 'NOT_YET_RELEASED',
                    season: currentSeason,
                    seasonYear: currentSeasonYear,
                });
                const { entries: filtered } = selectPersonalAiring([entry], noFilters, now);
                expect(filtered).toContainEqual(entry);
            });

            it('excludes a planning-sourced NOT_YET_RELEASED entry premiering in a different season', () => {
                const entry = createEntry({
                    listStatus: 'PLANNING',
                    status: 'NOT_YET_RELEASED',
                    season: 'WINTER',
                    seasonYear: otherSeasonYear,
                });
                const { entries: filtered } = selectPersonalAiring([entry], noFilters, now);
                expect(filtered).not.toContainEqual(entry);
            });

            it('excludes a planning-sourced NOT_YET_RELEASED entry with no season data at all', () => {
                const entry = createEntry({
                    listStatus: 'PLANNING',
                    status: 'NOT_YET_RELEASED',
                    season: undefined,
                    seasonYear: undefined,
                });
                const { entries: filtered } = selectPersonalAiring([entry], noFilters, now);
                expect(filtered).not.toContainEqual(entry);
            });

            it('excludes a planning-sourced HIATUS/CANCELLED entry', () => {
                const entries = [
                    createEntry({ listStatus: 'PLANNING', status: 'HIATUS' }),
                    createEntry({ listStatus: 'PLANNING', status: 'CANCELLED' }),
                ];
                const { entries: filtered } = selectPersonalAiring(entries, noFilters, now);
                expect(filtered).toHaveLength(0);
            });
        });

        describe('onlyNewSeason per-entry rule (applies to RELEASING entries regardless of origin)', () => {
            it('keeps RELEASING entries with undefined season when onlyNewSeason is true', () => {
                const entry = createEntry({
                    listStatus: 'WATCHING',
                    status: 'RELEASING',
                    season: undefined,
                    seasonYear: undefined,
                });
                const { entries: filtered } = selectPersonalAiring([entry], newSeasonOnly, now);
                expect(filtered).toContainEqual(entry);
            });

            it('keeps a RELEASING entry whose season matches the current season when onlyNewSeason is true', () => {
                const entry = createEntry({
                    listStatus: 'WATCHING',
                    status: 'RELEASING',
                    season: currentSeason,
                    seasonYear: currentSeasonYear,
                });
                const { entries: filtered } = selectPersonalAiring([entry], newSeasonOnly, now);
                expect(filtered).toContainEqual(entry);
            });

            it('excludes a RELEASING entry whose season does not match the current season when onlyNewSeason is true', () => {
                const entry = createEntry({
                    listStatus: 'WATCHING',
                    status: 'RELEASING',
                    season: 'WINTER',
                    seasonYear: otherSeasonYear,
                });
                const { entries: filtered } = selectPersonalAiring([entry], newSeasonOnly, now);
                expect(filtered).not.toContainEqual(entry);
            });

            it('includes all RELEASING entries regardless of season when onlyNewSeason is false', () => {
                const entries = [
                    createEntry({
                        listStatus: 'WATCHING',
                        status: 'RELEASING',
                        season: 'WINTER',
                        seasonYear: otherSeasonYear,
                    }),
                    createEntry({
                        listStatus: 'WATCHING',
                        status: 'RELEASING',
                        season: undefined,
                        seasonYear: undefined,
                    }),
                ];
                const { entries: filtered } = selectPersonalAiring(entries, noFilters, now);
                expect(filtered).toHaveLength(2);
            });
        });
    });
});
