import { describe, expect, it } from 'vitest';

import { planSeasonalAiring } from '../seasonal';

describe('planSeasonalAiring', () => {
    const december = new Date(2026, 11, 15);

    it('includes holdovers by default and still scopes hidden entries to the current season', () => {
        const { query, scope } = planSeasonalAiring('current', { formats: [], onlyNewSeason: false }, december);

        expect(query.status).toBe('RELEASING');
        expect(query.season).toBeUndefined();
        expect(query.formats).toBeUndefined();
        expect(scope).toBe('seasonal:WINTER:2027');
    });

    it('filters to the current season when only premieres are requested', () => {
        const { query } = planSeasonalAiring('current', { formats: ['TV'], limit: 10, onlyNewSeason: true }, december);

        expect(query).toEqual({
            status: 'RELEASING',
            season: { season: 'WINTER', seasonYear: 2027 },
            formats: ['TV'],
            limit: 10,
        });
    });
});
