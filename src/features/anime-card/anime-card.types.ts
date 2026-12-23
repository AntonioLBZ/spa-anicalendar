import type { AnimeEntry } from '@/domain/anime';

type AnimeCardProps = {
    /** The anime entry to display on the card. */
    entry: AnimeEntry;
    /** Whether to hide the anime's status (e.g. "Releasing", "Finished") on the card.
     * @default false
     */
    hideStatus?: boolean;
    /** Whether the calendar is in edit mode (cards become togglable instead of linking out). */
    isEditMode?: boolean;
    /** Whether this entry is currently marked hidden in the edit-mode draft selection. */
    isHidden?: boolean;
    /** Called when the card is activated while in edit mode. */
    onToggle?: () => void;
    /** Whether this is the single entry with the soonest upcoming airing time, across the visible calendar. */
    isNextAiring?: boolean;
    /** Whether today's episode has already aired (the entry sits in today's column, its next episode a week away); dims the card.
     * @default false
     */
    hasAiredToday?: boolean;
    /** Whether to render the "Ep X/Y" progress badge, when `entry.progress` is set. In seasonal mode `entry.progress` holds episodes aired so far rather than a user's watch count, so the badge is still meaningful.
     * @default true
     */
    showProgress?: boolean;
    /** Whether to render the "behind"/"caught up" watch-status indicator, which is only meaningful for a real per-user list. Off for entries with no per-user list (e.g. seasonal browsing).
     * @default true
     */
    showWatchStatus?: boolean;
    /** Position in the calendar's entrance wave; staggers the card's enter animation (capped).
     * @default 0
     */
    enterIndex?: number;
};

export type { AnimeCardProps };
