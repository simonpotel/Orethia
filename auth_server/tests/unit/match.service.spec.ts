import { MatchService } from '../../app/match/match.service';

describe('MatchService', () => {
    function makeDb() {
        const client = {
            query: jest.fn((query: string) => {
                if (query.includes('INSERT INTO matches')) {
                    return Promise.resolve({ rows: [{ id: 77 }] });
                }
                return Promise.resolve({ rows: [] });
            }),
            release: jest.fn(),
        };

        return {
            query: jest.fn().mockResolvedValue({ rows: [] }),
            getClient: jest.fn().mockResolvedValue(client),
            client,
        };
    }

    it('calcule le gain ranked avec la moyenne ELO des autres joueurs', async () => {
        const users = new Map([
            [1, { id: 1, elo: 1000, ranked_wins: 12, ranked_losses: 8 }],
            [2, { id: 2, elo: 1300, ranked_wins: 10, ranked_losses: 10 }],
            [3, { id: 3, elo: 1600, ranked_wins: 8, ranked_losses: 12 }],
        ]);
        const db = makeDb();
        const usersService = {
            findById: jest.fn((id: number) => Promise.resolve(users.get(id))),
        };
        const eloCalculator = {
            calculateNewElo: jest.fn((player: { elo: number }, opponentAvgElo: number) => player.elo + Math.round(opponentAvgElo / 100)),
        };
        const service = new MatchService(db as any, usersService as any, eloCalculator as any);

        await service.reportMatch({
            type: 'ranked',
            durationSeconds: 120,
            players: [
                { userId: 1, result: 'win' },
                { userId: 2, result: 'loss' },
                { userId: 3, result: 'loss' },
            ],
        });

        expect(eloCalculator.calculateNewElo).toHaveBeenNthCalledWith(
            1,
            expect.objectContaining({ userId: '1', elo: 1000, totalMatches: 20 }),
            1450,
            1,
        );
        expect(eloCalculator.calculateNewElo).toHaveBeenNthCalledWith(
            2,
            expect.objectContaining({ userId: '2', elo: 1300, totalMatches: 20 }),
            1300,
            0,
        );
        expect(eloCalculator.calculateNewElo).toHaveBeenNthCalledWith(
            3,
            expect.objectContaining({ userId: '3', elo: 1600, totalMatches: 20 }),
            1150,
            0,
        );
        expect(usersService.findById).toHaveBeenCalledTimes(3);
        expect(db.query).toHaveBeenNthCalledWith(
            1,
            expect.stringContaining('coins = coins + $3'),
            [15, 120, 22, 1],
        );
        expect(db.query).toHaveBeenNthCalledWith(
            2,
            expect.stringContaining('coins = coins + $3'),
            [13, 120, 12, 2],
        );
        expect(db.query).toHaveBeenNthCalledWith(
            3,
            expect.stringContaining('coins = coins + $3'),
            [12, 120, 12, 3],
        );
    });

    it('attribue des coins en unranked avec un bonus de victoire', async () => {
        const users = new Map([
            [1, { id: 1, elo: 1000, ranked_wins: 0, ranked_losses: 0 }],
            [2, { id: 2, elo: 1000, ranked_wins: 0, ranked_losses: 0 }],
        ]);
        const db = makeDb();
        const usersService = {
            findById: jest.fn((id: number) => Promise.resolve(users.get(id))),
        };
        const eloCalculator = {
            calculateNewElo: jest.fn(),
        };
        const service = new MatchService(db as any, usersService as any, eloCalculator as any);

        await service.reportMatch({
            type: 'unranked',
            durationSeconds: 300,
            players: [
                { userId: 1, result: 'win' },
                { userId: 2, result: 'loss' },
            ],
        });

        expect(eloCalculator.calculateNewElo).not.toHaveBeenCalled();
        expect(db.query).toHaveBeenNthCalledWith(
            1,
            expect.stringContaining('coins = coins + $2'),
            [300, 15, 1],
        );
        expect(db.query).toHaveBeenNthCalledWith(
            2,
            expect.stringContaining('coins = coins + $2'),
            [300, 8, 2],
        );
    });
});
