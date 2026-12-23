import { afterEach, describe, expect, it, vi } from 'vitest';

import { UserNotFoundError } from '@/application/airing/errors';
import { planSeasonalAiring } from '@/application/airing/seasonal';

import { airing } from '../airing';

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
});
