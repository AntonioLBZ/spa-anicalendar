import clsx from 'clsx';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useHover } from 'react-aria';

import { useSettingsContext } from '@/contexts/settings-context';
import { formatCountdown, getLocalAiringTime, getTimeUntilAiring, getWeeksUntilAiring } from '@/domain/airing';

import type { AnimeCardProps } from './anime-card.types';
import type { CSSProperties } from 'react';

const STATUS_META_MAP: Record<
    string,
    { variant: 'releasing' | 'finished' | 'hiatus' | 'cancelled' | 'upcoming'; key: string }
> = {
    RELEASING: { variant: 'releasing', key: 'releasing' },
    FINISHED: { variant: 'finished', key: 'finished' },
    HIATUS: { variant: 'hiatus', key: 'hiatus' },
    CANCELLED: { variant: 'cancelled', key: 'cancelled' },
    NOT_YET_RELEASED: { variant: 'upcoming', key: 'notYetReleased' },
};
const DEFAULT_STATUS_META = STATUS_META_MAP.NOT_YET_RELEASED;

// Beyond this many steps the entrance wave would feel slow, so later cards share the last delay.
const MAX_ENTER_INDEX = 12;

const useAnimeCard = (props: AnimeCardProps) => {
    const {
        entry,
        hideStatus = false,
        isEditMode = false,
        isHidden = false,
        onToggle,
        isNextAiring = false,
        hasAiredToday = false,
        showProgress = true,
        showWatchStatus = true,
        enterIndex = 0,
    } = props;
    const { timeFormat } = useSettingsContext();
    const t = useTranslations('animeCard');
    const titleId = `anime-title-${entry.id}`;
    const detailsId = `anime-details-${entry.id}`;
    const [isExpanded, setIsExpanded] = useState(false);
    const [isImageLoaded, setIsImageLoaded] = useState(false);
    const { hoverProps, isHovered } = useHover({});

    // entry.progress means "user's watch count" for a real per-user list
    const nextEp = entry.nextAiringEpisode;
    const hasProgress = showProgress && entry.progress !== undefined;
    const totalEpisodes = entry.episodes;
    const isPlanning = entry.listStatus === 'PLANNING';
    // A planned show isn't started, so it has no backlog to be behind on
    const pendingCount =
        showWatchStatus && hasProgress && nextEp && !isPlanning ? nextEp.episode - entry.progress! - 1 : -1;
    const statusMeta = STATUS_META_MAP[entry.status] ?? DEFAULT_STATUS_META;
    const countdown = nextEp ? getTimeUntilAiring(nextEp.airingAt) : null;

    let progressText: string | null = null;
    if (hasProgress) {
        progressText = totalEpisodes
            ? t('episodeProgress', { progress: entry.progress!, total: totalEpisodes })
            : t('episodeProgressUnknown', { progress: entry.progress! });
    }

    const progressAriaText = hasProgress
        ? t('episodeProgressAria', { progress: entry.progress!, total: totalEpisodes ?? t('unknown') })
        : null;
    const behindText = pendingCount > 0 ? t('behind', { count: pendingCount }) : null;
    const caughtUpText = pendingCount === 0 ? t('caughtUp') : null;
    const weeksAhead = nextEp ? getWeeksUntilAiring(nextEp.airingAt) : 0;
    let airingTimeText: React.ReactNode = null;
    if (nextEp) {
        const localTime = getLocalAiringTime(nextEp.airingAt, timeFormat);
        airingTimeText =
            weeksAhead > 0
                ? t.rich('airingTimeWeekSkip', {
                      time: localTime,
                      count: weeksAhead,
                      weeks: (chunks) => <span className="card__week-skip">{chunks}</span>,
                  })
                : localTime;
    }
    const countdownText = countdown && formatCountdown(t, countdown);
    // `minutes` is the countdown's last unit before airing, i.e. less than an hour left
    const isAiringSoon = isNextAiring && countdown?.unit === 'minutes';

    return {
        state: {
            isEditMode,
            isHidden,
            isExpanded,
            isNextAiring,
            isPlanning,
            hasProgress,
            alwaysShowTitle: !nextEp,
            showStatus: !hideStatus,
            statusVariant: statusMeta.variant,
            cardClassName: clsx(
                'card body-s',
                isExpanded && 'card--expanded',
                isHovered && 'card--hovered',
                isEditMode && 'card--edit-mode',
                isImageLoaded && 'card--image-loaded',
                isAiringSoon && 'card--airing-soon',
                hasAiredToday && 'card--aired'
            ),
            cardStyle: {
                '--card-index': Math.min(enterIndex, MAX_ENTER_INDEX),
                '--card-cover-color': entry.coverColor,
            } as CSSProperties,
            selectBadgeClassName: clsx('card__select-badge', !isHidden && 'card__select-badge--checked'),
        },
        copy: {
            progress: progressText,
            progressAria: progressAriaText,
            behind: behindText,
            caughtUp: caughtUpText,
            airingTime: airingTimeText,
            countdown: countdownText,
            status: t(`status.${statusMeta.key}`),
            next: t('next'),
            planning: t('planning'),
            toggleDetails: t('toggleDetails'),
        },
        actions: {
            onToggleHidden: () => onToggle?.(),
            onToggleExpanded: () => setIsExpanded((value) => !value),
            onImageLoad: () => setIsImageLoaded(true),
        },
        ids: {
            titleId,
            detailsId,
        },
        hoverProps,
    };
};

export { useAnimeCard };
