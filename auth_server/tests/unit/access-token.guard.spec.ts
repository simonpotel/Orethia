import { UnauthorizedException } from '@nestjs/common';

import { AccessTokenGuard } from '../../app/auth/access-token.guard';

describe('AccessTokenGuard', () => {
    function makeContext(req: any): any {
        return {
            switchToHttp: () => ({
                getRequest: () => req,
            }),
        };
    }

    it('rejects requests without a bearer token', async () => {
        const guard = new AccessTokenGuard({ validate: jest.fn() } as any);

        await expect(guard.canActivate(makeContext({ headers: {} }))).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('rejects invalid tokens', async () => {
        const guard = new AccessTokenGuard({
            validate: jest.fn().mockResolvedValue({ valid: false }),
        } as any);

        await expect(
            guard.canActivate(makeContext({ headers: { authorization: 'Bearer bad_token' } })),
        ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('stores auth data on the request for valid tokens', async () => {
        // ceci vérifie l’enrichissement du contexte http
        const req: any = { headers: { authorization: 'Bearer ok_token' } };
        const guard = new AccessTokenGuard({
            validate: jest.fn().mockResolvedValue({ valid: true, user_id: 9, session_id: 12 }),
        } as any);

        await expect(guard.canActivate(makeContext(req))).resolves.toBe(true);
        expect(req.auth).toEqual({ userId: 9, sessionId: 12 });
    });
});
