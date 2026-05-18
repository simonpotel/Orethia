import { AuthService } from '../../app/auth/auth.service';

jest.mock('../../app/utils/hashing', () => ({
    verifyPassword: jest.fn(),
    hashPassword: jest.fn(),
    burnCredentialTiming: jest.fn(),
    passwordRowHasArgon2Wrap: jest.fn(),
}));

describe('authservice.refresh (rotation tokens)', () => {
    it('invalidates all session tokens and creates a new pair', async () => {
        const usersService = {
            findById: jest.fn().mockResolvedValue({
                id: 1,
                email: 'a@b.c',
                pseudo: 'pseudo',
                avatar: null,
                elo: 0,
                unranked_wins: 0,
                unranked_losses: 0,
                unranked_playtime: 0,
                ranked_wins: 0,
                ranked_losses: 0,
                ranked_playtime: 0,
                created_at: new Date('2020-01-01T00:00:00.000Z'),
            }),
        } as any;
        const sessionsService = {
            touch: jest.fn().mockResolvedValue(undefined),
        } as any;
        const tokensService = {
            findByRaw: jest.fn().mockResolvedValue({
                user_id: 1,
                session_id: 42,
                type: 'refresh',
            }),
            deleteBySessionId: jest.fn().mockResolvedValue(undefined),
            create: jest
                .fn()
                .mockImplementation(async (input: any) => ({
                    ...input,
                    id: input.type === 'access' ? 100 : 101,
                    rawToken: input.type === 'access' ? 'new_access_raw' : 'new_refresh_raw',
                })),
        } as any;
        const profileService = {
            getProfileSummary: jest.fn().mockResolvedValue({
                rank: 1,
                recent_matches: [],
            }),
        } as any;

        const auth = new AuthService(usersService, sessionsService, tokensService, profileService);

        const res = await auth.refresh('old_refresh_raw');

        expect(tokensService.deleteBySessionId).toHaveBeenCalledWith(42);
        expect(sessionsService.touch).toHaveBeenCalledWith(42);
        expect(tokensService.create).toHaveBeenCalledTimes(2);

        const accessCall = tokensService.create.mock.calls.find((c: any[]) => c[0].type === 'access');
        const refreshCall = tokensService.create.mock.calls.find((c: any[]) => c[0].type === 'refresh');

        expect(accessCall[0]).toMatchObject({ user_id: 1, session_id: 42, type: 'access' });
        expect(refreshCall[0]).toMatchObject({ user_id: 1, session_id: 42, type: 'refresh' });
        expect(res.access_token).toBe('new_access_raw');
        expect(res.refresh_token).toBe('new_refresh_raw');
    });
});
