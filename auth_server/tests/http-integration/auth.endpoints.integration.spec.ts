import request = require('supertest');
import { Test } from '@nestjs/testing';

import { AppModule } from '../../app/app.module';
import { configureAppSecurity } from '../../main';
import { hashClientIp, hashToken } from '../../app/utils/hashing';

import { connectDb, ensureSchema, resetAuthTables } from './helpers/integrationDb';

describe('http-integration (auth + security)', () => {
    let app: any;
    let conn: import('pg').Client;

    beforeAll(async () => {
        conn = await connectDb();
        await ensureSchema(conn);

        const moduleRef = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();

        app = moduleRef.createNestApplication();
        configureAppSecurity(app);
        await app.init();
    });

    afterAll(async () => {
        await app.close();
        await conn.end();
    });

    beforeEach(async () => {
        await resetAuthTables(conn);
    });

    function randEmail(): string {
        return `u_${Date.now()}_${Math.random().toString(16).slice(2)}@b.com`;
    }

    const password = 'Aa123456';

    it('register -> validate: hashes password + stores token hashes + ip_hash + truncated user_agent', async () => {
        const email = randEmail();
        const pseudo = 'pseudo_' + Math.random().toString(16).slice(2, 10);
        const ua = 'ua_' + 'a'.repeat(650);

        const registerRes = await request(app.getHttpServer())
            .post('/auth/register')
            .set('x-forwarded-for', '1.2.3.4, 5.6.7.8')
            .set('user-agent', ua)
            .send({ email, pseudo, password, device_label: 'dev1' });

        expect(registerRes.status).toBe(201);

        const { user, access_token, refresh_token } = registerRes.body;

        const validateRes = await request(app.getHttpServer())
            .get('/auth/validate')
            .set('authorization', `Bearer ${access_token}`);

        expect(validateRes.status).toBe(200);
        expect(validateRes.body.valid).toBe(true);
        expect(validateRes.body.user_id).toBe(user.id);

        const sessionId = validateRes.body.session_id;

        const { rows: userRows } = await conn.query('SELECT password FROM users WHERE id = $1', [user.id]);
        const storedPassword = (userRows as any[])[0].password as string;
        expect(storedPassword).not.toBe(password);
        expect(storedPassword.startsWith('$argon2')).toBe(true);

        const { rows: sessionRows } = await conn.query(
            'SELECT ip_hash, user_agent FROM sessions WHERE id = $1',
            [sessionId],
        );
        const session = (sessionRows as any[])[0];
        expect(session.ip_hash).toBe(hashClientIp('1.2.3.4'));
        expect(session.user_agent).toBe(ua.slice(0, 512));

        const expectedAccessHash = hashToken(access_token);
        const expectedRefreshHash = hashToken(refresh_token);

        const { rows: accessTokenRows } = await conn.query(
            'SELECT type FROM tokens WHERE token = $1 AND type = $2',
            [expectedAccessHash, 'access'],
        );
        expect((accessTokenRows as any[]).length).toBe(1);

        const { rows: refreshTokenRows } = await conn.query(
            'SELECT type FROM tokens WHERE token = $1 AND type = $2',
            [expectedRefreshHash, 'refresh'],
        );
        expect((refreshTokenRows as any[]).length).toBe(1);

        // strict: le token brut ne doit pas être stocké
        const { rows: rawTokenRows } = await conn.query('SELECT id FROM tokens WHERE token = $1', [access_token]);
        expect((rawTokenRows as any[]).length).toBe(0);
    });

    it('refresh: invalidates old access/refresh and creates a new pair', async () => {
        const email = randEmail();
        const pseudo = 'pseudo_' + Math.random().toString(16).slice(2, 10);
        const ua = 'ua_' + 'b'.repeat(200);

        const registerRes = await request(app.getHttpServer())
            .post('/auth/register')
            .set('x-forwarded-for', '2.3.4.5')
            .set('user-agent', ua)
            .send({ email, pseudo, password, device_label: 'dev1' });
        expect(registerRes.status).toBe(201);

        const { user, access_token: access1, refresh_token: refresh1 } = registerRes.body;

        const validate1Res = await request(app.getHttpServer())
            .get('/auth/validate')
            .set('authorization', `Bearer ${access1}`);

        expect(validate1Res.status).toBe(200);
        expect(validate1Res.body.valid).toBe(true);
        const sessionId = validate1Res.body.session_id;
        expect(validate1Res.body.user_id).toBe(user.id);

        const refreshRes = await request(app.getHttpServer())
            .post('/auth/refresh')
            .set('authorization', `Bearer ${refresh1}`);

        expect(refreshRes.status).toBe(201);

        const { access_token: access2, refresh_token: refresh2 } = refreshRes.body;
        expect(access2).not.toBe(access1);
        expect(refresh2).not.toBe(refresh1);

        const validateOldAccess = await request(app.getHttpServer())
            .get('/auth/validate')
            .set('authorization', `Bearer ${access1}`);
        expect(validateOldAccess.status).toBe(200);
        expect(validateOldAccess.body.valid).toBe(false);

        // refresh brut passé à /validate doit rester invalide car type !== access
        const validateOldRefresh = await request(app.getHttpServer())
            .get('/auth/validate')
            .set('authorization', `Bearer ${refresh1}`);
        expect(validateOldRefresh.body.valid).toBe(false);

        const validateNewAccess = await request(app.getHttpServer())
            .get('/auth/validate')
            .set('authorization', `Bearer ${access2}`);
        expect(validateNewAccess.body.valid).toBe(true);
        expect(validateNewAccess.body.session_id).toBe(sessionId);
    });

    it('sessions/:id: revoke deletes session and invalidates token', async () => {
        const email = randEmail();
        const pseudo = 'pseudo_' + Math.random().toString(16).slice(2, 10);
        const ua = 'ua_' + 'c'.repeat(250);

        const registerRes = await request(app.getHttpServer())
            .post('/auth/register')
            .set('x-forwarded-for', '3.4.5.6')
            .set('user-agent', ua)
            .send({ email, pseudo, password, device_label: 'dev1' });
        expect(registerRes.status).toBe(201);

        const { user, access_token } = registerRes.body;

        const validateRes = await request(app.getHttpServer())
            .get('/auth/validate')
            .set('authorization', `Bearer ${access_token}`);
        expect(validateRes.body.valid).toBe(true);

        const sessionId = validateRes.body.session_id;

        const delRes = await request(app.getHttpServer())
            .delete(`/auth/sessions/${sessionId}`)
            .set('authorization', `Bearer ${access_token}`);

        expect(delRes.status).toBe(200);
        expect(delRes.body.success).toBe(true);

        const validateAfterRevoke = await request(app.getHttpServer())
            .get('/auth/validate')
            .set('authorization', `Bearer ${access_token}`);
        expect(validateAfterRevoke.body.valid).toBe(false);

        const { rows: sessionsRows } = await conn.query('SELECT id FROM sessions WHERE user_id = $1', [user.id]);
        expect((sessionsRows as any[]).length).toBe(0);
    });

    it('logout-all: deletes all user sessions', async () => {
        const email = randEmail();
        const pseudo = 'pseudo_' + Math.random().toString(16).slice(2, 10);

        const registerRes = await request(app.getHttpServer())
            .post('/auth/register')
            .set('x-forwarded-for', '4.5.6.7')
            .send({ email, pseudo, password, device_label: 'dev1' });
        expect(registerRes.status).toBe(201);

        const { user, access_token: access1 } = registerRes.body;

        const validate1Res = await request(app.getHttpServer())
            .get('/auth/validate')
            .set('authorization', `Bearer ${access1}`);
        expect(validate1Res.body.valid).toBe(true);
        const sessionId1 = validate1Res.body.session_id;

        const loginRes = await request(app.getHttpServer())
            .post('/auth/login')
            .set('x-forwarded-for', '4.5.6.8')
            .send({ email, password, device_label: 'dev2' });
        expect(loginRes.status).toBe(201);

        const { access_token: access2 } = loginRes.body;
        const validate2Res = await request(app.getHttpServer())
            .get('/auth/validate')
            .set('authorization', `Bearer ${access2}`);
        expect(validate2Res.body.valid).toBe(true);
        const sessionId2 = validate2Res.body.session_id;
        expect(sessionId2).not.toBe(sessionId1);

        const logoutAllRes = await request(app.getHttpServer())
            .post('/auth/logout-all')
            .set('authorization', `Bearer ${access1}`);
        expect(logoutAllRes.status).toBe(201);
        expect(logoutAllRes.body.success).toBe(true);

        const validateOld1 = await request(app.getHttpServer())
            .get('/auth/validate')
            .set('authorization', `Bearer ${access1}`);
        expect(validateOld1.body.valid).toBe(false);

        const validateOld2 = await request(app.getHttpServer())
            .get('/auth/validate')
            .set('authorization', `Bearer ${access2}`);
        expect(validateOld2.body.valid).toBe(false);

        const { rows: sessionsRows } = await conn.query('SELECT id FROM sessions WHERE user_id = $1', [user.id]);
        expect((sessionsRows as any[]).length).toBe(0);

        const { rows: tokensRows } = await conn.query('SELECT id FROM tokens WHERE user_id = $1', [user.id]);
        expect((tokensRows as any[]).length).toBe(0);
    });

    it('register: pseudo too long -> 400 (DTO validation protection)', async () => {
        const email = randEmail();
        const pseudo = 'p'.repeat(101);

        const res = await request(app.getHttpServer())
            .post('/auth/register')
            .send({ email, pseudo, password, device_label: 'dev1' });

        expect(res.status).toBe(400);
    });

    it('pseudo injection-like (always parameterized) + strict logout with refresh token -> 401', async () => {
        const email = randEmail();
        const pseudo = "test'); DROP TABLE users; -- ____" + 'x'.repeat(40); // <= 100 chars

        const registerRes = await request(app.getHttpServer())
            .post('/auth/register')
            .set('x-forwarded-for', '5.6.7.8')
            .send({ email, pseudo, password, device_label: 'dev1' });
        expect(registerRes.status).toBe(201);

        const { refresh_token, user } = registerRes.body;

        const logoutRes = await request(app.getHttpServer())
            .post('/auth/logout')
            .set('authorization', `Bearer ${refresh_token}`);

        expect(logoutRes.status).toBe(401);

        // strict: la table users existe encore et contient le user créé
        const { rows: usersRows } = await conn.query('SELECT COUNT(*) AS c FROM users WHERE id = $1', [user.id]);
        const count = Number((usersRows as any[])[0].c);
        expect(count).toBe(1);
    });
});

