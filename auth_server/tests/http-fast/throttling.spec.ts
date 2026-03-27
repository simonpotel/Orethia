import request = require('supertest');

import { createHttpFastApp } from './httpFastTestApp';

describe('http-fast (throttling)', () => {
    const authServiceMock = {
        register: jest.fn().mockResolvedValue({
            user: { id: 1, email: 'a@b.c', pseudo: 'abc', created_at: new Date() },
            access_token: 'at',
            refresh_token: 'rt',
        }),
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

    it('returns 429 after rate limit on /auth/register', async () => {
        const body = { email: 'a2@b.com', pseudo: 'abc', password: 'Aa123456', device_label: 'dev1' };

        const statuses: number[] = [];
        for (let i = 0; i < 10; i++) {
            const res = await request(app.getHttpServer()).post('/auth/register').send(body);
            statuses.push(res.status);
        }

        expect(statuses.slice(0, 8).every((s) => s !== 429)).toBe(true);
        expect(statuses.slice(8).some((s) => s === 429)).toBe(true);
        expect(authServiceMock.register).toHaveBeenCalledTimes(8);
    });
});

