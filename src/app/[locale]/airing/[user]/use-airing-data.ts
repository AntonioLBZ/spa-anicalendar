import { notFound } from 'next/navigation';
import { useEffect, useMemo } from 'react';

import { useMediaList, useUser } from '@/adapters/react-query/airing';
import { UserNotFoundError } from '@/application/airing/errors';
import { useSeasonalFilters } from '@/contexts';
import { accentFromProfileColor, useSettingsContext } from '@/contexts/settings-context';
import { useUserContext } from '@/contexts/user-context';
import { buildRequestedStatuses, selectPersonalAiring } from '@/domain/airing';
import { useRouter } from '@/lib/i18n/navigation';

import type { Provider } from '@/domain/anime';

const useAiringData = (userName: string | null, provider: Provider) => {
    const router = useRouter();
    const { setUser } = useUserContext();
    const { setProfileAccentColor } = useSettingsContext();
    const { filters } = useSeasonalFilters();
    const { formats, onlyNewSeason, userList } = filters;

    useEffect(() => {
        if (!userName?.trim()) {
            router.replace('/');
        }
    }, [userName, router]);

    const userQuery = useUser(provider, userName);

    useEffect(() => {
        if (!userQuery.data) return;
        setUser?.(userQuery.data);

        const profileAccent = accentFromProfileColor(userQuery.data.profileColor);
        if (profileAccent) setProfileAccentColor(profileAccent);
    }, [userQuery.data, setUser, setProfileAccentColor]);

    // Clear the header's user on unmount
    useEffect(() => {
        return () => setUser?.(undefined);
    }, [setUser]);

    const requestedStatuses = useMemo(() => buildRequestedStatuses(userList), [userList]);

    const mediaListQuery = useMediaList(provider, userQuery.data, requestedStatuses, { formats, onlyNewSeason });

    const queryError = userQuery.error ?? mediaListQuery.error ?? null;

    if (queryError instanceof UserNotFoundError) {
        notFound();
    }

    const { entries, filteredOutCount } = useMemo(
        () => selectPersonalAiring(mediaListQuery.data ?? [], { formats, onlyNewSeason }, new Date()),
        [mediaListQuery.data, formats, onlyNewSeason]
    );

    const retry = () => {
        if (userQuery.error) {
            userQuery.refetch();
        } else if (mediaListQuery.error) {
            mediaListQuery.refetch();
        }
    };

    return {
        state: {
            error: queryError,
            isLoading: userQuery.isLoading || mediaListQuery.isLoading,
        },
        data: {
            user: userQuery.data,
            entries,
            filteredOutCount,
        },
        actions: {
            retry,
        },
    };
};

export { useAiringData };
