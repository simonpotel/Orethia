import { BadRequestException, UnauthorizedException } from '@nestjs/common';

import { AuthService } from '../../app/auth/auth.service';

// on mock le module hashing pour éviter des calculs lourds en unit tests
jest.mock('../../app/utils/hashing', () => ({
    verifyPassword: jest.fn(),
    hashPassword: jest.fn(),
    burnCredentialTiming: jest.fn(),
    passwordRowHasArgon2Wrap: jest.fn(),
}));

describe('authservice.logout (security)', () => {
    it('rejects a refresh token (strict)', async () => {
        const usersService = {} as any;
        const sessionsService = {
            deleteByIdForUser: jest.fn().mockResolvedValue(true),
        } as any;
        const tokensService = {
            findByRaw: jest.fn().mockResolvedValue({
                user_id: 1,
                session_id: 10,
                type: 'refresh',
            }),
        } as any;
        const profileService = {} as any;

        const auth = new AuthService(usersService, sessionsService, tokensService, profileService);

        await expect(auth.logout('refresh_raw_token')).rejects.toThrow(
            new UnauthorizedException('invalid token'),
        );
        expect(sessionsService.deleteByIdForUser).not.toHaveBeenCalled();
    });

    it('accepts an access token and revokes the session', async () => {
        const usersService = {} as any;
        const sessionsService = {
            deleteByIdForUser: jest.fn().mockResolvedValue(true),
        } as any;
        const tokensService = {
            findByRaw: jest.fn().mockResolvedValue({
                user_id: 1,
                session_id: 10,
                type: 'access',
            }),
        } as any;
        const profileService = {} as any;

        const auth = new AuthService(usersService, sessionsService, tokensService, profileService);

        await expect(auth.logout('access_raw_token')).resolves.toEqual({ success: true });
        expect(sessionsService.deleteByIdForUser).toHaveBeenCalledWith(10, 1);
    });

    it('returns unauthorized if token is not found', async () => {
        const usersService = {} as any;
        const sessionsService = {
            deleteByIdForUser: jest.fn(),
        } as any;
        const tokensService = {
            findByRaw: jest.fn().mockResolvedValue(null),
        } as any;
        const profileService = {} as any;

        const auth = new AuthService(usersService, sessionsService, tokensService, profileService);

        await expect(auth.logout('unknown_token')).rejects.toBeInstanceOf(UnauthorizedException);
    });
});
