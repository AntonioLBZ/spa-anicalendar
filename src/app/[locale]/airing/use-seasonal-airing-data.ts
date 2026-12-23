import { useSeasonalMedia } from '@/adapters/react-query/airing';
import { planSeasonalAiring } from '@/application/airing/seasonal';
import { useSeasonalFilters } from '@/contexts';

const useSeasonalAiringData = (which: 'current' | 'next' = 'current') => {
    const { filters } = useSeasonalFilters();
    const plan = planSeasonalAiring(
        which,
        { formats: filters.formats, limit: filters.topN, onlyNewSeason: filters.onlyNewSeason },
        new Date()
    );
    const seasonalQuery = useSeasonalMedia(plan);

    const entries = seasonalQuery.data ?? [];

    return {
        state: {
            error: seasonalQuery.error ?? null,
            isLoading: seasonalQuery.isLoading,
        },
        data: {
            entries,
            filters,
            scope: plan.scope,
        },
        actions: {
            retry: () => seasonalQuery.refetch(),
        },
    };
};

export { useSeasonalAiringData };
