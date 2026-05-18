import { BadRequestException, ValidationPipe } from '@nestjs/common';

import { AuthController } from '../../app/auth/auth.controller';
import { RegisterDto } from '../../app/dto/auth.dto';

describe('http-fast (security headers + validation)', () => {
    const authServiceMock = {
        register: jest.fn(),
        login: jest.fn(),
        logout: jest.fn(),
        validate: jest.fn(),
        refresh: jest.fn(),
        listSessions: jest.fn(),
        revokeSession: jest.fn(),
        logoutAll: jest.fn(),
    };

    let controller: AuthController;

    beforeEach(() => {
        controller = new AuthController(authServiceMock as any);
    });

    it('returns valid:false without bearer on /auth/validate', async () => {
        // ceci vérifie le retour canonique sans en-tête d’authentification
        await expect(controller.validate(undefined as any)).resolves.toEqual({
            valid: false,
            user_id: 0,
            pseudo: '',
            session_id: 0,
            type: '',
            expires_at: new Date(0),
        });
    });

    it('rejects non-whitelisted fields (forbidNonWhitelisted)', async () => {
        const pipe = new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true });

        await expect(
            pipe.transform(
                {
                    email: 'a@b.com',
                    pseudo: 'abc',
                    password: 'Aa123456',
                    device_label: 'dev1',
                    extra_field: 'nope',
                },
                {
                    type: 'body',
                    metatype: RegisterDto,
                    data: '',
                },
            ),
        ).rejects.toBeInstanceOf(BadRequestException);
    });
});
