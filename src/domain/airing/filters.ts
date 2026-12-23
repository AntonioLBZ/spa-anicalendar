import type { AnimeEntry } from '@/domain/anime';

type ContentFilter = 'sfw' | 'plus16' | 'plus18';

const filterByContent = (entries: AnimeEntry[], contentFilter: ContentFilter): AnimeEntry[] => {
    if (contentFilter === 'plus18') return entries;

    return entries.filter((entry) => {
        if (contentFilter === 'sfw') {
            return !entry.isAdult && !entry.genres.includes('Ecchi');
        }
        return !entry.isAdult;
    });
};

const filterByHidden = (entries: AnimeEntry[], hiddenIds: number[]): AnimeEntry[] => {
    if (hiddenIds.length === 0) return entries;

    return entries.filter((entry) => !hiddenIds.includes(entry.id));
};

export { filterByContent, filterByHidden };
export type { ContentFilter };
