import type { PartialDate } from '@/domain/anime';

function parseEndDate(endDate: string | null | undefined): PartialDate {
    if (!endDate) {
        return {};
    }

    const [year, month, day] = endDate.split('-').map(Number);

    return {
        year,
        month: month ?? undefined,
        day: day ?? undefined,
    };
}

export { parseEndDate };
