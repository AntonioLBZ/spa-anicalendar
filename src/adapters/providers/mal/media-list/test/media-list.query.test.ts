import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createMalProvider } from '../../mal.provider';
import { getMediaList } from '../media-list.query';

import type { MalAnimeListEntry } from '../media-list.types';

const malFetchMock = vi.hoisted(() => vi.fn());
const noAiringLookup = { byMalIds: async () => ({}) };

vi.mock('../../client', () => ({
    malFetch: malFetchMock,
}));

function entry(id: number): MalAnimeListEntry {
    return {
        node: { id, title: `Anime ${id}`, status: 'finished_airing', media_type: 'tv' },
        list_status: {
            status: 'watching',
            score: 0,
            num_episodes_watched: 0,
            is_rewatching: false,
            updated_at: '2026-01-01T00:00:00+00:00',
        },
    };
}

describe('getMediaList', () => {
    beforeEach(() => {
        malFetchMock.mockReset();
    });

    it('issues a single request with status=watching by default', async () => {
        malFetchMock.mockResolvedValueOnce({ data: [entry(1)] });

        const result = await getMediaList(noAiringLookup, 'lanzorzx');

        expect(malFetchMock).toHaveBeenCalledTimes(1);
        expect(malFetchMock.mock.calls[0][0]).toContain('status=watching');
        expect(result).toHaveLength(1);
    });

    it('issues two requests and merges results when both WATCHING and PLANNING are requested', async () => {
        malFetchMock.mockResolvedValueOnce({ data: [entry(1)] }).mockResolvedValueOnce({ data: [entry(2)] });

        const result = await getMediaList(noAiringLookup, 'lanzorzx', ['WATCHING', 'PLANNING']);

        expect(malFetchMock).toHaveBeenCalledTimes(2);
        expect(malFetchMock.mock.calls[0][0]).toContain('status=watching');
        expect(malFetchMock.mock.calls[1][0]).toContain('status=plan_to_watch');
        expect(result.map((e) => e.id).sort()).toEqual([1, 2]);
    });

    it('issues a single request with status=plan_to_watch when only PLANNING is requested', async () => {
        malFetchMock.mockResolvedValueOnce({ data: [entry(3)] });

        await getMediaList(noAiringLookup, 'lanzorzx', ['PLANNING']);

        expect(malFetchMock).toHaveBeenCalledTimes(1);
        expect(malFetchMock.mock.calls[0][0]).toContain('status=plan_to_watch');
    });

    it('enriches airing entries through the lookup supplied to the provider', async () => {
        const airingEntry = entry(21);
        airingEntry.node.status = 'currently_airing';
        malFetchMock.mockResolvedValueOnce({ data: [airingEntry, entry(22)] });
        const nextAiringEpisode = { airingAt: 1784470560, episode: 1170 };
        const byMalIds = vi.fn().mockResolvedValue({ 21: { nextAiringEpisode, coverColor: '#e4a15d' } });
        const provider = createMalProvider({ byMalIds });
        const user = { id: 1, name: 'lanzorzx', avatarUrl: '', siteUrl: '' };

        const entries = await provider.getMediaList(user, ['WATCHING']);

        expect(byMalIds).toHaveBeenCalledWith([21]);
        expect(entries[0]).toMatchObject({ id: 21, nextAiringEpisode, coverColor: '#e4a15d' });
        expect(entries[1].nextAiringEpisode).toBeUndefined();
    });
});
