import type { MediaListFilters, SeasonalCatalog, SeasonalCatalogQuery, UserListProvider } from './ports';
import type { MediaListEntryStatus, Provider, User } from '@/domain/anime';

function createAiringApplication(userLists: Record<Provider, UserListProvider>, seasonalCatalog: SeasonalCatalog) {
    return {
        getUser: (provider: Provider, name: string) => userLists[provider].getUserByName(name),
        getMediaList: (provider: Provider, user: User, statuses: MediaListEntryStatus[], filters?: MediaListFilters) =>
            userLists[provider].getMediaList(user, statuses, filters),
        getSeasonalMedia: (query: SeasonalCatalogQuery) => seasonalCatalog.getSeasonalMedia(query),
    };
}

export { createAiringApplication };
