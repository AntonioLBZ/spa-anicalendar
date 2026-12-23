import { afterEach, describe, expect, it, vi } from 'vitest';

import { UserNotFoundError } from '@/application/airing/errors';
import { planSeasonalAiring } from '@/application/airing/seasonal';

import { airing } from '../airing';

const user = { id: 1, name: 'someone', avatarUrl: '', siteUrl: '' };
const nextAiringEpisode = { airingAt: 1798306200, episode: 3 };

describe('airing composition', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it.each([
        { provider: 'anilist', url: 'https://graphql.anilist.co' },
        { provider: 'kitsu', url: 'https://kitsu.app/api/edge/users?filter[name]=missing&page[limit]=1' },
        { provider: 'myanimelist', url: '/api/mal/user/missing' },
    ] as const)('uses the $provider adapter and reports HTTP 404 as user not found', async ({ provider, url }) => {
        const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 404 }));
        vi.stubGlobal('fetch', fetchMock);

        await expect(airing.getUser(provider, 'missing')).rejects.toThrow(UserNotFoundError);

        expect(fetchMock.mock.calls[0][0]).toBe(url);
    });

    it('routes the seasonal catalogue directly to AniList', async () => {
        const fetchMock = vi.fn().mockResolvedValue(Response.json({ data: { Page: { media: [] } } }));
        vi.stubGlobal('fetch', fetchMock);

        const { query } = planSeasonalAiring('next', { limit: 10, onlyNewSeason: false }, new Date(2026, 10, 15));
        const entries = await airing.getSeasonalMedia(query);

        expect(entries).toEqual([]);
        const [url, options] = fetchMock.mock.calls[0];
        expect(url).toBe('https://graphql.anilist.co');
        expect(JSON.parse(options.body).variables).toMatchObject({
            season: 'WINTER',
            seasonYear: 2027,
            status: 'NOT_YET_RELEASED',
            perPage: 10,
        });
    });

    it('uses the schedule supplied in the AniList personal list without a separate lookup', async () => {
        const fetchMock = vi.fn().mockResolvedValue(
            Response.json({
                data: {
                    Page: {
                        pageInfo: { hasNextPage: false },
                        mediaList: [
                            {
                                id: 4,
                                mediaId: 42,
                                status: 'CURRENT',
                                media: {
                                    title: { userPreferred: 'Airing anime' },
                                    coverImage: { large: '' },
                                    endDate: {},
                                    status: 'RELEASING',
                                    nextAiringEpisode,
                                },
                            },
                        ],
                    },
                },
            })
        );
        vi.stubGlobal('fetch', fetchMock);

        const entries = await airing.getMediaList('anilist', user, ['WATCHING']);

        expect(entries).toMatchObject([{ id: 4, mediaId: 42, listStatus: 'WATCHING', nextAiringEpisode }]);
        expect(fetchMock).toHaveBeenCalledOnce();
        const [url, options] = fetchMock.mock.calls[0];
        expect(url).toBe('https://graphql.anilist.co');
        expect(JSON.parse(options.body).variables).toMatchObject({ userId: 1, statusIn: ['CURRENT', 'REPEATING'] });
    });

    it('combines a MyAnimeList list from the server route with schedules matched by MAL ID', async () => {
        const fetchMock = vi
            .fn()
            .mockResolvedValueOnce(
                Response.json({
                    data: [
                        {
                            node: { id: 21, title: 'Airing anime', status: 'currently_airing', media_type: 'tv' },
                            list_status: { status: 'watching', num_episodes_watched: 1 },
                        },
                    ],
                })
            )
            .mockResolvedValueOnce(Response.json({ data: { Page: { media: [{ idMal: 21, nextAiringEpisode }] } } }));
        vi.stubGlobal('fetch', fetchMock);

        const entries = await airing.getMediaList('myanimelist', user, ['WATCHING']);

        expect(entries).toMatchObject([{ id: 21, listStatus: 'WATCHING', nextAiringEpisode }]);
        expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
            '/api/mal/animelist/someone?status=watching',
            'https://graphql.anilist.co',
        ]);
        expect(JSON.parse(fetchMock.mock.calls[1][1].body).variables.idMalIn).toEqual([21]);
    });

    it('uses the AniList mapping when a Kitsu entry has no MAL ID', async () => {
        const fetchMock = vi
            .fn()
            .mockResolvedValueOnce(
                Response.json({
                    data: [
                        {
                            id: '5',
                            type: 'libraryEntries',
                            attributes: { status: 'current' },
                            relationships: { anime: { data: { type: 'anime', id: '7' } } },
                        },
                    ],
                    included: [
                        {
                            id: '7',
                            type: 'anime',
                            attributes: { canonicalTitle: 'Airing anime', slug: 'airing-anime', status: 'current' },
                            relationships: { mappings: { data: [{ id: '8', type: 'mappings' }] } },
                        },
                        { id: '8', type: 'mappings', attributes: { externalSite: 'anilist/anime', externalId: '42' } },
                    ],
                })
            )
            .mockResolvedValueOnce(Response.json({ data: { Page: { media: [{ id: 42, nextAiringEpisode }] } } }));
        vi.stubGlobal('fetch', fetchMock);

        const entries = await airing.getMediaList('kitsu', user, ['WATCHING']);

        expect(entries).toMatchObject([{ id: 5, mediaId: 7, listStatus: 'WATCHING', nextAiringEpisode }]);
        expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
            expect.stringContaining('https://kitsu.app/api/edge/library-entries?filter[user_id]=1'),
            'https://graphql.anilist.co',
        ]);
        expect(JSON.parse(fetchMock.mock.calls[1][1].body).variables.idIn).toEqual([42]);
    });
});
