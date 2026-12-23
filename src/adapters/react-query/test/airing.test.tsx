import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useMediaList, useUser, userQueryOptions } from '../airing';

import type { MediaListEntryStatus, Provider } from '@/domain/anime';
import type { ReactNode } from 'react';

const { getUser, getMediaList } = vi.hoisted(() => ({ getUser: vi.fn(), getMediaList: vi.fn() }));
vi.mock('@/composition/airing', () => ({ airing: { getUser, getMediaList } }));

const user = { id: 1, name: 'testuser', avatarUrl: '', siteUrl: '' };

function queryHarness() {
    const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    return { client, wrapper };
}

beforeEach(() => {
    getUser.mockReset();
    getMediaList.mockReset();
});

describe('airing queries', () => {
    it('reuses the profile fetched on the home page and isolates it by provider', async () => {
        const { client, wrapper } = queryHarness();
        const kitsuUser = { ...user, id: 2 };
        getUser.mockResolvedValueOnce(user).mockResolvedValueOnce(kitsuUser);

        await client.fetchQuery(userQueryOptions('anilist', user.name));
        const { result, rerender } = renderHook(
            ({ provider }: { provider: Provider }) => useUser(provider, user.name),
            {
                initialProps: { provider: 'anilist' },
                wrapper,
            }
        );

        expect(result.current.data).toEqual(user);
        expect(getUser).toHaveBeenCalledTimes(1);

        rerender({ provider: 'kitsu' });
        await waitFor(() => expect(result.current.data).toEqual(kitsuUser));
        expect(getUser).toHaveBeenLastCalledWith('kitsu', user.name);
    });

    it('refetches for a new list selection, but not when the same statuses are reordered', async () => {
        const { wrapper } = queryHarness();
        getMediaList.mockResolvedValueOnce([{ id: 1 }]).mockResolvedValueOnce([{ id: 1 }, { id: 2 }]);
        const initialProps: { statuses?: MediaListEntryStatus[] } = {};

        const { result, rerender } = renderHook(
            ({ statuses }: { statuses?: MediaListEntryStatus[] }) => useMediaList('anilist', user, statuses),
            { initialProps, wrapper }
        );
        await waitFor(() => expect(result.current.data).toEqual([{ id: 1 }]));
        expect(getMediaList).toHaveBeenLastCalledWith('anilist', user, ['WATCHING'], undefined);

        rerender({ statuses: ['PLANNING', 'WATCHING'] });
        await waitFor(() => expect(result.current.data).toEqual([{ id: 1 }, { id: 2 }]));

        rerender({ statuses: ['WATCHING', 'PLANNING'] });
        expect(result.current.data).toEqual([{ id: 1 }, { id: 2 }]);
        expect(getMediaList).toHaveBeenCalledTimes(2);
    });
});
