import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getSeasonalMedia } from '../seasonal.query';

const releasing = { status: 'RELEASING' } as const;

describe('getSeasonalMedia', () => {
    let fetchMock: ReturnType<typeof vi.fn>;

    beforeEach(() => {
        fetchMock = vi.fn();
        vi.stubGlobal('fetch', fetchMock);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('issues exactly one request for a single page of up to 50 entries, no pagination loop', async () => {
        const media = Array.from({ length: 50 }, (_, i) => ({
            id: i + 1,
            coverImage: { medium: '', large: '' },
            chapters: null,
            episodes: null,
            duration: null,
            status: 'RELEASING',
            nextAiringEpisode: null,
            siteUrl: '',
            title: { userPreferred: `Anime ${i + 1}` },
            endDate: { day: null, month: null, year: null },
            isAdult: false,
            season: 'FALL',
            genres: [],
        }));

        fetchMock.mockResolvedValueOnce(new Response(JSON.stringify({ data: { Page: { media } } }), { status: 200 }));

        const result = await getSeasonalMedia(releasing);

        expect(fetchMock).toHaveBeenCalledTimes(1);
        expect(result).toHaveLength(50);
    });

    it('sends format_in when formats are provided, and omits it when they are not', async () => {
        fetchMock.mockImplementation(
            async () => new Response(JSON.stringify({ data: { Page: { media: [] } } }), { status: 200 })
        );

        await getSeasonalMedia({ ...releasing, formats: ['MOVIE', 'OVA'] });
        const body = JSON.parse(fetchMock.mock.calls[0][1].body);
        expect(body.variables.format_in).toEqual(['MOVIE', 'OVA']);

        await getSeasonalMedia(releasing);
        const secondBody = JSON.parse(fetchMock.mock.calls[1][1].body);
        expect(secondBody.variables.format_in).toBeUndefined();
    });

    it('omits the season variables when the request has no season restriction', async () => {
        fetchMock.mockImplementation(
            async () => new Response(JSON.stringify({ data: { Page: { media: [] } } }), { status: 200 })
        );

        await getSeasonalMedia(releasing);
        const body = JSON.parse(fetchMock.mock.calls[0][1].body);
        expect(body.variables.status).toBe('RELEASING');
        expect(body.variables.season).toBeUndefined();
        expect(body.variables.seasonYear).toBeUndefined();
    });

    it('maps the requested status, season and year to AniList variables', async () => {
        fetchMock.mockImplementation(
            async () => new Response(JSON.stringify({ data: { Page: { media: [] } } }), { status: 200 })
        );

        await getSeasonalMedia({ status: 'NOT_YET_RELEASED', season: { season: 'WINTER', seasonYear: 2027 } });
        const body = JSON.parse(fetchMock.mock.calls[0][1].body);
        expect(body.variables.status).toBe('NOT_YET_RELEASED');
        expect(body.variables.season).toBe('WINTER');
        expect(body.variables.seasonYear).toBe(2027);
    });

    it('clamps perPage to the AniList max of 50', async () => {
        fetchMock.mockResolvedValue(new Response(JSON.stringify({ data: { Page: { media: [] } } }), { status: 200 }));

        await getSeasonalMedia({ ...releasing, limit: 100 });
        const body = JSON.parse(fetchMock.mock.calls[0][1].body);
        expect(body.variables.perPage).toBe(50);
    });
});
