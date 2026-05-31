import { MatchmakingService } from '../../app/matchmaking/matchmaking.service';
import { QueuedPlayer } from '../../app/matchmaking/matchmaking.types';

const makePlayer = (overrides: Partial<QueuedPlayer> & { userId: string }): QueuedPlayer => ({
    type: 'unranked',
    elo: 1000,
    totalMatches: 0,
    searchStartTime: Date.now(),
    ...overrides,
});

describe('MatchmakingService status helpers', () => {
    let service: MatchmakingService;

    beforeEach(() => {
        service = new MatchmakingService();
    });

    it('returns a bounded elo delta', () => {
        // ceci vérifie la borne haute de la fenêtre elo
        expect(service.getAllowedDelta(0)).toBe(100);
        expect(service.getAllowedDelta(5_000)).toBe(150);
        expect(service.getAllowedDelta(60_000)).toBe(400);
    });

    it('returns queue status without force-start when the minimum is not met', () => {
        service.addToQueue(makePlayer({ userId: 'solo', type: 'ranked', searchStartTime: Date.now() - 2_000 }));

        expect(service.getStatusFor('solo')).toEqual(
            expect.objectContaining({
                type: 'ranked',
                queueSize: 1,
                forceStartInMs: null,
            }),
        );
    });

    it('starts force-start countdown when the minimum player count is reached', () => {
        const oldest = Date.now() - 12_000;
        service.addToQueue(makePlayer({ userId: 'u1', type: 'unranked', searchStartTime: oldest }));
        service.addToQueue(makePlayer({ userId: 'u2', type: 'unranked', searchStartTime: Date.now() - 3_000 }));

        const status = service.getStatusFor('u2');

        expect(status).toEqual(
            expect.objectContaining({
                type: 'unranked',
                queueSize: 2,
            }),
        );
        expect(status?.forceStartInMs).toBeGreaterThan(9_000);
        expect(status?.forceStartInMs).toBeLessThanOrEqual(10_000);
    });
});
