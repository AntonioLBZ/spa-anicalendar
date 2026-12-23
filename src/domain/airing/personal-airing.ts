import { isFinishedInCurrentSeason, startedInCurrentSeason } from './season';

import type { AnimeEntry, MediaFormat, MediaListEntryStatus } from '@/domain/anime';

interface AiringFilters {
    formats: readonly MediaFormat[];
    onlyNewSeason: boolean;
}

interface UserListFilter {
    watching: boolean;
    planning: boolean;
}

function buildRequestedStatuses(userList: UserListFilter): MediaListEntryStatus[] {
    const statuses: MediaListEntryStatus[] = [];
    if (userList.watching) statuses.push('WATCHING');
    if (userList.planning) statuses.push('PLANNING');
    return statuses.length > 0 ? statuses : ['WATCHING'];
}

function selectPersonalAiring(mediaList: readonly AnimeEntry[], filters: AiringFilters, now: Date) {
    const eligibleEntries = mediaList.filter((entry) => {
        if (entry.status === 'RELEASING' || entry.listStatus === 'WATCHING') {
            return true;
        }

        if (entry.status === 'FINISHED') {
            return isFinishedInCurrentSeason(entry, now);
        }

        return entry.status === 'NOT_YET_RELEASED' && startedInCurrentSeason(entry, now);
    });

    const entries = eligibleEntries.filter((entry) => {
        if (filters.formats.length > 0 && (entry.format === undefined || !filters.formats.includes(entry.format))) {
            return false;
        }

        if (filters.onlyNewSeason && entry.status === 'RELEASING') {
            return startedInCurrentSeason(entry, now) || (entry.season === undefined && entry.seasonYear === undefined);
        }

        return true;
    });

    return { entries, filteredOutCount: eligibleEntries.length - entries.length };
}

export { buildRequestedStatuses, selectPersonalAiring };
