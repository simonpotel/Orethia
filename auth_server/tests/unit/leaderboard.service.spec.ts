import { LeaderboardService } from '../../app/leaderboard/leaderboard.service';

describe('LeaderboardService', () => {
    it('refreshes both materialized views', async () => {
        // ceci vérifie les deux requêtes de rafraîchissement
        const db = {
            query: jest.fn().mockResolvedValue({ rows: [] }),
        } as any;

        const service = new LeaderboardService(db);
        await service.refreshViews();

        expect(db.query).toHaveBeenNthCalledWith(1, 'REFRESH MATERIALIZED VIEW CONCURRENTLY leaderboard_ranked');
        expect(db.query).toHaveBeenNthCalledWith(2, 'REFRESH MATERIALIZED VIEW CONCURRENTLY leaderboard_unranked');
    });

    it('selects the ranked view and clamps the limit', async () => {
        const db = {
            query: jest.fn().mockResolvedValue({ rows: [] }),
        } as any;

        const service = new LeaderboardService(db);
        await service.getLeaderboard('ranked', 5_000);

        expect(db.query).toHaveBeenCalledWith(
            expect.stringContaining('FROM leaderboard_ranked'),
            [1000],
        );
    });

    it('maps database rows to numeric leaderboard entries', async () => {
        const db = {
            query: jest.fn().mockResolvedValue({
                rows: [
                    {
                        rank: '1',
                        id: '7',
                        pseudo: 'alpha',
                        avatar: null,
                        elo: '2400',
                        wins: '12',
                        losses: '3',
                        playtime: '3600',
                    },
                ],
            }),
        } as any;

        const service = new LeaderboardService(db);

        await expect(service.getLeaderboard('unranked', 5)).resolves.toEqual([
            {
                rank: 1,
                id: 7,
                pseudo: 'alpha',
                avatar: null,
                elo: 2400,
                wins: 12,
                losses: 3,
                playtime: 3600,
            },
        ]);
    });
});
