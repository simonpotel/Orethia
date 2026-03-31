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
        const db = {
            findToken: jest.fn().mockResolvedValue({
                user_id: 1,
                session_id: 10,
                type: 'refresh',
            }),
            deleteSessionByIdForUser: jest.fn().mockResolvedValue(true),
        } as any;

        const auth = new AuthService(db);

        await expect(auth.logout('refresh_raw_token')).rejects.toThrow(
            new UnauthorizedException('invalid token'),
        );
        expect(db.deleteSessionByIdForUser).not.toHaveBeenCalled();
    });

    it('accepts an access token and revokes the session', async () => {
        const db = {
            findToken: jest.fn().mockResolvedValue({
                user_id: 1,
                session_id: 10,
                type: 'access',
            }),
            deleteSessionByIdForUser: jest.fn().mockResolvedValue(true),
        } as any;

        const auth = new AuthService(db);

        await expect(auth.logout('access_raw_token')).resolves.toEqual({ success: true });
        expect(db.deleteSessionByIdForUser).toHaveBeenCalledWith(10, 1);
    });

    it('returns unauthorized if token is not found', async () => {
        const db = {
            findToken: jest.fn().mockResolvedValue(null),
            deleteSessionByIdForUser: jest.fn(),
        } as any;

        const auth = new AuthService(db);

        await expect(auth.logout('unknown_token')).rejects.toBeInstanceOf(UnauthorizedException);
    });
});

