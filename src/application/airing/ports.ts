import type { AiringInfo, AnimeEntry, MediaFormat, MediaListEntryStatus, MediaSeason, User } from '@/domain/anime';

interface MediaListFilters {
    formats: MediaFormat[];
    onlyNewSeason: boolean;
}

interface UserListProvider {
    getUserByName(name: string): Promise<User>;
    getMediaList(user: User, statuses: MediaListEntryStatus[], filters?: MediaListFilters): Promise<AnimeEntry[]>;
}

interface SeasonalCatalogQuery {
    status: 'RELEASING' | 'NOT_YET_RELEASED';
    season?: { season: MediaSeason; seasonYear: number };
    formats?: MediaFormat[];
    limit?: number;
}

interface SeasonalCatalog {
    getSeasonalMedia(query: SeasonalCatalogQuery): Promise<AnimeEntry[]>;
}

interface AiringLookupEntry {
    nextAiringEpisode?: AiringInfo;
    season?: MediaSeason;
    seasonYear?: number;
    coverColor?: string;
}

type AiringLookupResult = Record<number, AiringLookupEntry>;

interface AiringLookup {
    byMalIds(ids: number[]): Promise<AiringLookupResult>;
    byAnilistIds(ids: number[]): Promise<AiringLookupResult>;
}

export type {
    UserListProvider,
    MediaListFilters,
    SeasonalCatalog,
    SeasonalCatalogQuery,
    AiringLookup,
    AiringLookupEntry,
    AiringLookupResult,
};
