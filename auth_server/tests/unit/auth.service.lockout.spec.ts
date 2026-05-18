import { UnauthorizedException } from '@nestjs/common';

import { AuthService } from '../../app/auth/auth.service';
import { burnCredentialTiming, passwordRowHasArgon2Wrap, verifyPassword, hashPassword } from '../../app/utils/hashing';

jest.mock('../../app/utils/hashing', () => ({
    verifyPassword: jest.fn(),
    hashPassword: jest.fn(),
    burnCredentialTiming: jest.fn(),
    passwordRowHasArgon2Wrap: jest.fn(),
}));

const mockedVerifyPassword = verifyPassword as jest.MockedFunction<typeof verifyPassword>;

describe('authservice.login (lockout)', () => {
    it('rejects when locked_until is in the future (without verifying password)', async () => {
        mockedVerifyPassword.mockResolvedValue(true);

        const lockedUntil = new Date(Date.now() + 10_000);

        const usersService = {
            findByEmail: jest.fn().mockResolvedValue({
                id: 1,
                locked_until: lockedUntil,
                salt: 'salt',
                password: 'stored',
            }),
            incrementFailedLogin: jest.fn(),
            setLockedUntil: jest.fn(),
        } as any;
        const sessionsService = {} as any;
        const tokensService = {} as any;
        const profileService = {} as any;

        const auth = new AuthService(usersService, sessionsService, tokensService, profileService);

        await expect(
            auth.login({ email: 'a@b.c', password: 'wrong' } as any, {
                device_label: null,
                user_agent: null,
                ip_hash: null,
            }),
        ).rejects.toThrow(new UnauthorizedException('invalid credentials'));

        expect(mockedVerifyPassword).not.toHaveBeenCalled();
        expect(usersService.incrementFailedLogin).not.toHaveBeenCalled();
    });

    it('applies lockout when threshold is reached', async () => {
        mockedVerifyPassword.mockResolvedValue(false);

        const usersService = {
            findByEmail: jest.fn().mockResolvedValue({
                id: 2,
                locked_until: null,
                salt: 'salt',
                password: 'stored',
            }),
            incrementFailedLogin: jest.fn().mockResolvedValue(2),
            setLockedUntil: jest.fn().mockResolvedValue(undefined),
            resetLockout: jest.fn(),
        } as any;
        const sessionsService = {} as any;
        const tokensService = {} as any;
        const profileService = {} as any;

        const auth = new AuthService(usersService, sessionsService, tokensService, profileService);

        await expect(
            auth.login({ email: 'a@b.c', password: 'wrong' } as any, {
                device_label: null,
                user_agent: null,
                ip_hash: null,
            }),
        ).rejects.toThrow(new UnauthorizedException('invalid credentials'));

        expect(usersService.incrementFailedLogin).toHaveBeenCalledWith(2);
        expect(usersService.setLockedUntil).toHaveBeenCalled();
        const until = usersService.setLockedUntil.mock.calls[0][1] as Date;
        // doit être proche de now + AUTH_LOCKOUT_MS
        const ms = until.getTime() - Date.now();
        expect(ms).toBeGreaterThan(500);
        expect(ms).toBeLessThan(10_000);
    });
});
