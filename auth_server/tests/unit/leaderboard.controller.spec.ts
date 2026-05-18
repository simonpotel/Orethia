import { LeaderboardController } from '../../app/leaderboard/leaderboard.controller';

describe('LeaderboardController', () => {
    it('uses unranked as the default mode', async () => {
        const leaderboardService = {
            getLeaderboard: jest.fn().mockResolvedValue([]),
        } as any;

        const controller = new LeaderboardController(leaderboardService);
        await controller.getLeaderboard(undefined);

        expect(leaderboardService.getLeaderboard).toHaveBeenCalledWith('unranked', 100);
    });

    it('passes ranked through when requested', async () => {
        // ceci vérifie le seul mode explicite accepté
        const leaderboardService = {
            getLeaderboard: jest.fn().mockResolvedValue([]),
        } as any;

        const controller = new LeaderboardController(leaderboardService);
        await controller.getLeaderboard('ranked');

        expect(leaderboardService.getLeaderboard).toHaveBeenCalledWith('ranked', 100);
    });
});
