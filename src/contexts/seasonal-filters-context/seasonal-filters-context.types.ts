import type { ContentFilter } from '@/domain/airing';
import type { MediaFormat } from '@/domain/anime';

type SeasonalFiltersState = {
    /** Explicitly selected formats. Empty array means "all formats". */
    formats: MediaFormat[];
    /** Anonymous browsing only. */
    topN: number;
    onlyNewSeason: boolean;
    /** Signed-in browsing only. */
    userList: { watching: boolean; planning: boolean };
    contentFilter: ContentFilter;
};

export type { SeasonalFiltersState, ContentFilter };
