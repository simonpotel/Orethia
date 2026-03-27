import request = require('supertest');

import { createHttpFastApp } from './httpFastTestApp';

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

    let app: any;

    beforeAll(async () => {
        app = await createHttpFastApp(authServiceMock);
    });

    afterAll(async () => {
        await app.close();
    });

    it('returns valid:false without bearer on /auth/validate', async () => {
        const res = await request(app.getHttpServer()).get('/auth/validate');

        expect(res.status).toBe(200);
        expect(res.headers['x-content-type-options']).toBe('nosniff');
        expect(res.body.valid).toBe(false);
        expect(res.body.user_id).toBe(0);
        expect(res.body.session_id).toBe(0);
    });

    it('rejects non-whitelisted fields (forbidNonWhitelisted)', async () => {
        const body = {
            email: 'a@b.com',
            pseudo: 'abc',
            password: 'Aa123456',
            device_label: 'dev1',
            extra_field: 'nope',
        };

        const res = await request(app.getHttpServer()).post('/auth/register').send(body);
        expect(res.status).toBe(400);
    });
});

