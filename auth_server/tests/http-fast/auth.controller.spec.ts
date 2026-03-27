import request = require('supertest');

import { hashClientIp } from '../../app/utils/hashing';
import { createHttpFastApp } from './httpFastTestApp';

describe('http-fast (controller + auth guard)', () => {
    const authServiceMock = {
        register: jest.fn().mockResolvedValue({
            user: { id: 1, email: 'a@b.c', pseudo: 'abc', created_at: new Date() },
            access_token: 'access_raw_token',
            refresh_token: 'refresh_raw_token',
        }),
        login: jest.fn(),
        logout: jest.fn(),
        validate: jest.fn(),
        refresh: jest.fn(),
        listSessions: jest.fn().mockResolvedValue([]),
        revokeSession: jest.fn(),
        logoutAll: jest.fn(),
    };

    let app: any;

    beforeAll(async () => {
        authServiceMock.validate.mockResolvedValue({
            valid: true,
            user_id: 5,
            session_id: 6,
            type: 'access',
            expires_at: new Date(Date.now() + 60_000),
        });

        app = await createHttpFastApp(authServiceMock);
    });

    afterAll(async () => {
        await app.close();
    });

    it('extracts IP from x-forwarded-for and builds ip_hash', async () => {
        const ua = 'ua_' + 'a'.repeat(600);

        const res = await request(app.getHttpServer())
            .post('/auth/register')
            .set('x-forwarded-for', '1.2.3.4, 5.6.7.8')
            .set('user-agent', ua)
            .send({
                email: 'u1@b.com',
                pseudo: 'abc',
                password: 'Aa123456',
                device_label: 'dev1',
            });

        expect(res.status).toBe(201);
        expect(authServiceMock.register).toHaveBeenCalledTimes(1);

        const [, meta] = authServiceMock.register.mock.calls[0];
        expect(meta.device_label).toBe('dev1');
        expect(meta.user_agent).toBe(ua.slice(0, 512));
        expect(meta.ip_hash).toBe(hashClientIp('1.2.3.4'));
    });

    it('calls validate with raw token, then listSessions with the same token', async () => {
        const token = 'access_raw_token';

        const res = await request(app.getHttpServer())
            .get('/auth/sessions')
            .set('authorization', `Bearer ${token}`);

        expect(res.status).toBe(200);
        expect(authServiceMock.validate).toHaveBeenCalledWith(token);
        expect(authServiceMock.listSessions).toHaveBeenCalledWith(token);
    });
});

