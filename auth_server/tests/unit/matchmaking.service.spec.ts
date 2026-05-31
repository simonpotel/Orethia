import { MatchmakingService } from '../../app/matchmaking/matchmaking.service';
import { QueuedPlayer } from '../../app/matchmaking/matchmaking.types';

const makePlayer = (overrides: Partial<QueuedPlayer> & { userId: string }): QueuedPlayer => ({
    type: 'unranked',
    elo: 1000,
    totalMatches: 0,
    searchStartTime: Date.now(),
    ...overrides,
});

describe('MatchmakingService', () => {
    let service: MatchmakingService;

    beforeEach(() => {
        service = new MatchmakingService();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('keeps ranked and unranked queues separate', () => {
        service.addToQueue(makePlayer({ userId: 'u1', type: 'ranked', searchStartTime: Date.now() - 60_000 }));
        service.addToQueue(makePlayer({ userId: 'u2', type: 'unranked', searchStartTime: Date.now() - 60_000 }));
        expect(service.processQueue().length).toBe(0);
    });

    it('does not match fresh unranked players below max lobby size', () => {
        service.addToQueue(makePlayer({ userId: 'u1', elo: 1000, type: 'unranked' }));
        service.addToQueue(makePlayer({ userId: 'u2', elo: 9000, type: 'unranked' }));
        expect(service.processQueue().length).toBe(0);
    });

    it('force-matches unranked 10s after the queue reaches 2+ players regardless of elo', () => {
        jest.useFakeTimers().setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
        service.addToQueue(makePlayer({ userId: 'u1', elo: 1000, type: 'unranked', searchStartTime: Date.now() - 31_000 }));
        service.addToQueue(makePlayer({ userId: 'u2', elo: 9000, type: 'unranked' }));
        jest.advanceTimersByTime(10_000);
        const matches = service.processQueue();
        expect(matches.length).toBe(1);
        expect(matches[0].players.length).toBe(2);
        expect(matches[0].type).toBe('unranked');
    });

    it('instantly forms a 9-player lobby when 9+ players are available', () => {
        for (let i = 0; i < 9; i++) {
            service.addToQueue(makePlayer({ userId: `u${i}`, elo: 1000 + i, type: 'unranked' }));
        }
        const matches = service.processQueue();
        expect(matches.length).toBe(1);
        expect(matches[0].players.length).toBe(9);
    });

    it('blocks ranked match when elo delta exceeds early-wait limit', () => {
        service.addToQueue(makePlayer({ userId: 'u1', elo: 1000, type: 'ranked' }));
        service.addToQueue(makePlayer({ userId: 'u2', elo: 1200, type: 'ranked' }));
        expect(service.processQueue().length).toBe(0);
    });

    it('instantly forms a ranked lobby of 9 when all players are within delta', () => {
        for (let i = 0; i < 9; i++) {
            service.addToQueue(makePlayer({ userId: `r${i}`, elo: 1000 + i * 10, type: 'ranked' }));
        }
        const matches = service.processQueue();
        expect(matches.length).toBe(1);
        expect(matches[0].players.length).toBe(9);
        expect(matches[0].type).toBe('ranked');
    });

    it('skips far-elo players when filling a ranked lobby of 9', () => {
        for (let i = 0; i < 8; i++) {
            service.addToQueue(makePlayer({ userId: `r${i}`, elo: 1000 + i * 10, type: 'ranked' }));
        }
        service.addToQueue(makePlayer({ userId: 'far', elo: 5000, type: 'ranked' }));
        expect(service.processQueue().length).toBe(0);
    });

    it('force-matches ranked after 30s even with large elo gap', () => {
        jest.useFakeTimers().setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
        service.addToQueue(makePlayer({ userId: 'u1', elo: 1000, type: 'ranked', searchStartTime: Date.now() - 31_000 }));
        service.addToQueue(makePlayer({ userId: 'u2', elo: 5000, type: 'ranked' }));
        jest.advanceTimersByTime(30_000);
        const matches = service.processQueue();
        expect(matches.length).toBe(1);
        expect(matches[0].players.length).toBe(2);
    });

    it('forms a lobby of 9 then leaves remainder when not enough waited', () => {
        for (let i = 0; i < 12; i++) {
            service.addToQueue(makePlayer({ userId: `u${i}`, elo: 1000 + i, type: 'unranked' }));
        }
        const matches = service.processQueue();
        expect(matches.length).toBe(1);
        expect(matches[0].players.length).toBe(9);
    });

    it('forms a 9-lobby then a smaller forced lobby when the queue has been ready for 10s', () => {
        jest.useFakeTimers().setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
        const old = Date.now() - 31_000;
        for (let i = 0; i < 12; i++) {
            service.addToQueue(makePlayer({ userId: `u${i}`, elo: 1000 + i, type: 'unranked', searchStartTime: old }));
        }
        jest.advanceTimersByTime(10_000);
        const matches = service.processQueue();
        expect(matches.length).toBe(2);
        expect(matches[0].players.length).toBe(9);
        expect(matches[1].players.length).toBe(3);
    });

    it('removes a player from both queues on removeFromQueue', () => {
        service.addToQueue(makePlayer({ userId: 'u1', type: 'ranked', searchStartTime: Date.now() - 60_000 }));
        service.addToQueue(makePlayer({ userId: 'u2', type: 'ranked', searchStartTime: Date.now() - 60_000 }));
        service.removeFromQueue('u1');
        expect(service.processQueue().length).toBe(0);
    });
});
