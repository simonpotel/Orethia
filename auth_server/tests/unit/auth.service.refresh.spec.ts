import { AuthService } from '../../app/auth/auth.service';

jest.mock('../../app/utils/hashing', () => ({
    verifyPassword: jest.fn(),
    hashPassword: jest.fn(),
    burnCredentialTiming: jest.fn(),
    passwordRowHasArgon2Wrap: jest.fn(),
}));

describe('authservice.refresh (rotation tokens)', () => {
    it('invalidates all session tokens and creates a new pair', async () => {
        const db = {
            findToken: jest.fn().mockResolvedValue({
                user_id: 1,
                session_id: 42,
                type: 'refresh',
            }),
            findUserById: jest.fn().mockResolvedValue({
                id: 1,
                email: 'a@b.c',
                pseudo: 'pseudo',
                created_at: new Date('2020-01-01T00:00:00.000Z'),
            }),
            deleteTokensBySessionId: jest.fn().mockResolvedValue(undefined),
            touchSession: jest.fn().mockResolvedValue(undefined),
            createToken: jest
                .fn()
                // premier token: access, deuxième token: refresh
                .mockImplementation(async (input: any) => ({
                    ...input,
                    id: input.type === 'access' ? 100 : 101,
                    rawToken: input.type === 'access' ? 'new_access_raw' : 'new_refresh_raw',
                })),
        } as any;

        const auth = new AuthService(db);

        const res = await auth.refresh('old_refresh_raw');

        expect(db.deleteTokensBySessionId).toHaveBeenCalledWith(42);
        expect(db.touchSession).toHaveBeenCalledWith(42);
        expect(db.createToken).toHaveBeenCalledTimes(2);

        const accessCall = db.createToken.mock.calls.find((c: any[]) => c[0].type === 'access');
        const refreshCall = db.createToken.mock.calls.find((c: any[]) => c[0].type === 'refresh');

        expect(accessCall[0]).toMatchObject({ user_id: 1, session_id: 42, type: 'access' });
        expect(refreshCall[0]).toMatchObject({ user_id: 1, session_id: 42, type: 'refresh' });
        expect(res.access_token).toBe('new_access_raw');
        expect(res.refresh_token).toBe('new_refresh_raw');
    });
});

