import { useQuery } from '@tanstack/react-query';

import { airing } from '@/composition/airing';

import type { MediaListFilters } from '@/application/airing/ports';
import type { SeasonalAiringPlan } from '@/application/airing/seasonal';
import type { MediaListEntryStatus, Provider, User } from '@/domain/anime';

const userQueryOptions = (provider: Provider, userName: string | null) => ({
    queryKey: ['user', provider, userName] as const,
    queryFn: () => airing.getUser(provider, userName!),
});

const useUser = (provider: Provider, userName: string | null) =>
    useQuery({
        ...userQueryOptions(provider, userName),
        enabled: !!userName?.trim(),
    });

const useMediaList = (
    provider: Provider,
    user: User | undefined,
    statuses: MediaListEntryStatus[] = ['WATCHING'],
    filters?: MediaListFilters
) => {
    const userName = user?.name;
    const statusKey = [...statuses].sort().join(',');
    // The filters only narrow PLANNING fetches, so they must not refetch a plain watching list
    const filterKey = statuses.includes('PLANNING')
        ? `${[...(filters?.formats ?? [])].sort().join(',')}|${filters?.onlyNewSeason ?? false}`
        : '';

    return useQuery({
        queryKey: ['mediaList', provider, userName, statusKey, filterKey],
        queryFn: () => airing.getMediaList(provider, user!, statuses, filters),
        enabled: !!user,
    });
};

const useSeasonalMedia = ({ query, scope }: SeasonalAiringPlan) =>
    useQuery({
        queryKey: ['seasonal', scope, query],
        queryFn: () => airing.getSeasonalMedia(query),
    });

export { useUser, useMediaList, useSeasonalMedia, userQueryOptions };
