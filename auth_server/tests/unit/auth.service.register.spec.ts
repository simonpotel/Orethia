import { BadRequestException } from '@nestjs/common';

import { burnCredentialTiming } from '../../app/utils/hashing';
import { AuthService } from '../../app/auth/auth.service';

jest.mock('../../app/utils/hashing', () => ({
    verifyPassword: jest.fn(),
    hashPassword: jest.fn(),
    burnCredentialTiming: jest.fn(),
    passwordRowHasArgon2Wrap: jest.fn(),
}));

const mockedBurn = burnCredentialTiming as jest.MockedFunction<typeof burnCredentialTiming>;

describe('authservice.register (security)', () => {
    it('rejects existing email with generic message + burns timing', async () => {
        mockedBurn.mockResolvedValue(undefined);

        const usersService = {
            findByEmail: jest.fn().mockResolvedValue({
                id: 1,
                email: 'a@b.c',
                pseudo: 'p',
            }),
        } as any;
        const sessionsService = {} as any;
        const tokensService = {} as any;
        const profileService = {} as any;

        const auth = new AuthService(usersService, sessionsService, tokensService, profileService);

        await expect(
            auth.register(
                { email: 'a@b.c', pseudo: 'p', password: 'Aa123456' } as any,
                { device_label: null, user_agent: null, ip_hash: null },
            ),
        ).rejects.toThrow(new BadRequestException('registration_failed'));

        expect(usersService.findByEmail).toHaveBeenCalledWith('a@b.c');
        expect(mockedBurn).toHaveBeenCalled();
    });
});
