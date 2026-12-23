import { getCurrentSeason } from '@/domain/airing';

import { getCandidateAnimeIds, getMediaList } from './media-list';
import { getUserByName } from './user-data';

import type { AiringLookup, MediaListFilters, UserListProvider } from '@/application/airing/ports';
import type { AnimeEntry, User } from '@/domain/anime';

const NO_FILTERS: MediaListFilters = { formats: [], onlyNewSeason: false };

// Kitsu's library-entries filter can't filter by the underlying anime's season/format, so
// planning entries are narrowed via a candidate anime id set from the anime catalog instead of
// paging through the user's entire (potentially huge) planning list.
async function fetchPlanningEntries(
    airingLookup: AiringLookup,
    user: User,
    filters: MediaListFilters
): Promise<AnimeEntry[]> {
    const { season, seasonYear } = getCurrentSeason();
    const { formats, onlyNewSeason } = filters;

    const idQueries = [getCandidateAnimeIds({ season, seasonYear, formats })];
    if (!onlyNewSeason) {
        idQueries.push(getCandidateAnimeIds({ status: 'current', formats }));
    }

    const candidateIds = [...new Set((await Promise.all(idQueries)).flat())];

    return getMediaList(airingLookup, user, ['PLANNING'], candidateIds);
}

const createKitsuProvider = (airingLookup: AiringLookup): UserListProvider => ({
    getUserByName,
    getMediaList: async (user, statuses, filters = NO_FILTERS): Promise<AnimeEntry[]> => {
        const results = await Promise.all(
            statuses.map((status) =>
                status === 'PLANNING'
                    ? fetchPlanningEntries(airingLookup, user, filters)
                    : getMediaList(airingLookup, user, [status])
            )
        );

        return results.flat();
    },
});

export { createKitsuProvider };
