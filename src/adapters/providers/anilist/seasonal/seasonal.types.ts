import type { AnilistMediaType } from '../media-list/media-list.types';
import type { MediaFormat, MediaSeason, MediaStatus } from '@/domain/anime';

type AnilistMediaSort = 'POPULARITY_DESC' | 'POPULARITY';

interface AnilistSeasonalMedia {
    id: number;
    coverImage: { medium: string; large: string; color: string | null };
    chapters: number | null;
    episodes: number | null;
    duration: number | null;
    status: string;
    nextAiringEpisode: { airingAt: number; episode: number } | null;
    siteUrl: string;
    title: { userPreferred: string };
    endDate: { day: number | null; month: number | null; year: number | null };
    isAdult: boolean;
    season: string | null;
    seasonYear: number | null;
    genres: string[];
}

interface AnilistSeasonalResponse {
    Page: {
        media: AnilistSeasonalMedia[];
    };
}

interface AnilistSeasonalVariables {
    season?: MediaSeason;
    seasonYear?: number;
    type?: AnilistMediaType;
    format_in?: MediaFormat[];
    status?: MediaStatus;
    sort?: AnilistMediaSort[];
    perPage?: number;
}

export type { AnilistMediaSort, AnilistSeasonalMedia, AnilistSeasonalResponse, AnilistSeasonalVariables };
