import { APP_GUARD } from '@nestjs/core';
import { INestApplication } from '@nestjs/common';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { Test } from '@nestjs/testing';

import { configureAppSecurity } from '../../main';
import { AuthController } from '../../app/auth/auth.controller';
import { AccessTokenGuard } from '../../app/auth/access-token.guard';
import { AuthService } from '../../app/auth/auth.service';

// helper pour éviter de recopier le même bootstrap dans chaque spec
export async function createHttpFastApp(authServiceMock: any): Promise<INestApplication> {
    const moduleRef = await Test.createTestingModule({
        imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 60 }])],
        controllers: [AuthController],
        providers: [
            AccessTokenGuard,
            { provide: AuthService, useValue: authServiceMock },
            { provide: APP_GUARD, useClass: ThrottlerGuard },
        ],
    }).compile();

    const app = moduleRef.createNestApplication();
    configureAppSecurity(app);
    await app.init();
    return app;
}

export function getHttpFastServer(app: INestApplication): any {
    // ceci expose le serveur nest pour d’éventuels tests locaux
    return app.getHttpServer();
}
