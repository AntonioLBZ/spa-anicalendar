import { anilistAiringLookup } from '@/adapters/providers/anilist/airing-lookup';
import { anilistProvider } from '@/adapters/providers/anilist/anilist.provider';
import { getSeasonalMedia } from '@/adapters/providers/anilist/seasonal';
import { createKitsuProvider } from '@/adapters/providers/kitsu/kitsu.provider';
import { createMalProvider } from '@/adapters/providers/mal/mal.provider';
import { createAiringApplication } from '@/application/airing/airing';

const airing = createAiringApplication(
    {
        anilist: anilistProvider,
        myanimelist: createMalProvider(anilistAiringLookup),
        kitsu: createKitsuProvider(anilistAiringLookup),
    },
    { getSeasonalMedia }
);

export { airing };
