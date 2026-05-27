import { AuthService } from '../../app/auth/auth.service';

jest.mock('../../app/utils/hashing', () => ({
    verifyPassword: jest.fn(),
    hashPassword: jest.fn(),
    burnCredentialTiming: jest.fn(),
    passwordRowHasArgon2Wrap: jest.fn(),
}));

describe('authservice.validate', () => {
    it('returns a valid result for an access token', async () => {
        // ceci couvre un chemin positif manquant dans authservice
        const usersService = {
            findById: jest.fn().mockResolvedValue({
                id: 7,
                pseudo: 'alpha',
            }),
        } as any;
        const sessionsService = {
            touch: jest.fn().mockResolvedValue(undefined),
        } as any;
        const tokensService = {
            findByRaw: jest.fn().mockResolvedValue({
                user_id: 7,
                session_id: 21,
                type: 'access',
                expires_at: new Date('2030-01-01T00:00:00.000Z'),
            }),
        } as any;
        const profileService = {} as any;

        const auth = new AuthService(usersService, sessionsService, tokensService, profileService);
        const result = await auth.validate('good_access_token');

        expect(result).toEqual({
            valid: true,
            user_id: 7,
            pseudo: 'alpha',
            avatar: '/avatars/Viking-blue.webp',
            session_id: 21,
            type: 'access',
            expires_at: new Date('2030-01-01T00:00:00.000Z'),
        });
        expect(sessionsService.touch).toHaveBeenCalledWith(21);
    });

    it('returns the canonical invalid shape for a missing token', async () => {
        const auth = new AuthService(
            { findById: jest.fn() } as any,
            { touch: jest.fn() } as any,
            { findByRaw: jest.fn().mockResolvedValue(null) } as any,
            {} as any,
        );

        await expect(auth.validate('missing')).resolves.toEqual({
            valid: false,
            user_id: 0,
            pseudo: '',
            avatar: null,
            session_id: 0,
            type: '',
            expires_at: new Date(0),
        });
    });
});
