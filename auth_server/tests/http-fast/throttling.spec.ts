import { THROTTLER_LIMIT, THROTTLER_TTL } from '@nestjs/throttler/dist/throttler.constants';

import { AuthController } from '../../app/auth/auth.controller';

describe('http-fast (throttling)', () => {
    it('declares the register route throttle policy', () => {
        // ceci vérifie la configuration de throttling sans réseau
        const handler = AuthController.prototype.register;

        expect(Reflect.getMetadata(THROTTLER_LIMIT + 'default', handler)).toBe(8);
        expect(Reflect.getMetadata(THROTTLER_TTL + 'default', handler)).toBe(60000);
    });
});
