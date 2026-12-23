import { getCurrentSeason, getNextSeason } from '@/domain/airing';

import type { SeasonalCatalogQuery } from './ports';

interface SeasonalAiringPlan {
    query: SeasonalCatalogQuery;
    scope: string;
}

function planSeasonalAiring(
    which: 'current' | 'next',
    filters: Pick<SeasonalCatalogQuery, 'formats' | 'limit'> & { onlyNewSeason: boolean },
    now: Date
): SeasonalAiringPlan {
    const isNext = which === 'next';
    const season = isNext ? getNextSeason(now) : getCurrentSeason(now);

    return {
        query: {
            status: isNext ? 'NOT_YET_RELEASED' : 'RELEASING',
            season: isNext || filters.onlyNewSeason ? season : undefined,
            formats: filters.formats?.length ? filters.formats : undefined,
            limit: filters.limit,
        },
        scope: `seasonal:${season.season}:${season.seasonYear}`,
    };
}

export { planSeasonalAiring };
export type { SeasonalAiringPlan };
