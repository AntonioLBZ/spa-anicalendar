import { getMediaList } from './media-list';
import { getUserByName } from './user-data';

import type { AiringLookup, UserListProvider } from '@/application/airing/ports';

const createMalProvider = (airingLookup: Pick<AiringLookup, 'byMalIds'>): UserListProvider => ({
    getUserByName,
    getMediaList: (user, statuses) => getMediaList(airingLookup, user.name, statuses),
});

export { createMalProvider };
