import { RankService } from '../../app/matchmaking/rank.service';
import { Rank } from '../../app/matchmaking/matchmaking.types';

describe('RankService', () => {
    const service = new RankService();

    it('returns the expected rank at each elo threshold', () => {
        // ceci vérifie les bornes nominales
        expect(service.getRankForElo(0)).toBe(Rank.BRONZE);
        expect(service.getRankForElo(800)).toBe(Rank.SILVER);
        expect(service.getRankForElo(1200)).toBe(Rank.GOLD);
        expect(service.getRankForElo(1650)).toBe(Rank.PLATINIUM);
        expect(service.getRankForElo(2100)).toBe(Rank.DIAMOND);
        expect(service.getRankForElo(2600)).toBe(Rank.CHAMPION);
        expect(service.getRankForElo(3300)).toBe(Rank.GRAND_CHAMPION);
        expect(service.getRankForElo(4500)).toBe(Rank.ORETHIAN_LEGEND);
    });

    it('does not apply decay below diamond', () => {
        const lastRankedMatchAt = new Date('2026-01-01T00:00:00.000Z');
        const currentDate = new Date('2026-03-01T00:00:00.000Z');

        expect(service.applyDecay(2000, lastRankedMatchAt, currentDate)).toBe(2000);
    });

    it('does not apply decay before fourteen inactive days', () => {
        const lastRankedMatchAt = new Date('2026-01-01T00:00:00.000Z');
        const currentDate = new Date('2026-01-14T00:00:00.000Z');

        expect(service.applyDecay(2200, lastRankedMatchAt, currentDate)).toBe(2200);
    });

    it('applies weekly decay after the grace period', () => {
        // ceci vérifie la perte par tranches de sept jours
        const lastRankedMatchAt = new Date('2026-01-01T00:00:00.000Z');
        const currentDate = new Date('2026-01-29T00:00:00.000Z');

        expect(service.applyDecay(2200, lastRankedMatchAt, currentDate)).toBe(2160);
    });

    it('never decays below diamond minus one', () => {
        const lastRankedMatchAt = new Date('2025-01-01T00:00:00.000Z');
        const currentDate = new Date('2026-05-01T00:00:00.000Z');

        expect(service.applyDecay(2110, lastRankedMatchAt, currentDate)).toBe(2099);
    });
});
