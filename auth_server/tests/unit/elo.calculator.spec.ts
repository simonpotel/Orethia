import { EloCalculator } from '../../app/matchmaking/elo.calculator';

describe('EloCalculator', () => {
    const calculator = new EloCalculator();

    it('returns the expected k-factor for new players', () => {
        expect(calculator.getKFactor({ userId: 'u1', elo: 1000, totalMatches: 4 })).toBe(80);
    });

    it('returns the expected score for equal elo players', () => {
        // ceci vérifie le cas symétrique le plus simple
        expect(calculator.calculateExpectedScore(1500, 1500)).toBeCloseTo(0.5, 5);
    });

    it('increases elo after a win against an equal opponent', () => {
        const next = calculator.calculateNewElo({ userId: 'u1', elo: 1200, totalMatches: 30 }, 1200, 1);
        expect(next).toBeGreaterThan(1200);
    });

    it('clamps the new elo to zero', () => {
        // ceci force une perte sous zéro avant le clamp
        const next = calculator.calculateNewElo({ userId: 'u1', elo: 5, totalMatches: 30 }, 0, 0);
        expect(next).toBe(0);
    });
});
