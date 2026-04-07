import request = require('supertest');
import { Test } from '@nestjs/testing';

import { AppModule } from '../../app/app.module';
import { configureAppSecurity } from '../../main';

import { connectDb, ensureSchema, resetAuthTables } from './helpers/integrationDb';

describe('http-integration (social)', () => {
    let app: any;
    let conn: any;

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

    async function registerUser() {
        const email = randEmail();
        const pseudo = 'pseudo_' + Math.random().toString(16).slice(2, 10);
        const res = await request(app.getHttpServer())
            .post('/auth/register')
            .set('x-forwarded-for', '1.2.3.4')
            .send({ email, pseudo, password, device_label: 'dev1' });
        expect(res.status).toBe(201);
        return res.body as { user: { id: number }; access_token: string; refresh_token: string };
    }

    it('friend request -> accept -> list friends -> messages -> remove', async () => {
        const u1 = await registerUser();
        const u2 = await registerUser();

        const reqRes = await request(app.getHttpServer())
            .post('/social/friends/requests')
            .set('authorization', `Bearer ${u1.access_token}`)
            .send({ user_id: u2.user.id });
        expect(reqRes.status).toBe(201);
        expect(reqRes.body.friendship).toBeTruthy();

        const listReqU2 = await request(app.getHttpServer())
            .get('/social/friends/requests')
            .set('authorization', `Bearer ${u2.access_token}`);
        expect(listReqU2.status).toBe(200);
        expect(listReqU2.body.incoming.length).toBe(1);
        expect(listReqU2.body.incoming[0].from.id).toBe(u1.user.id);

        const acceptRes = await request(app.getHttpServer())
            .post(`/social/friends/requests/${u1.user.id}/accept`)
            .set('authorization', `Bearer ${u2.access_token}`)
            .send({});
        expect(acceptRes.status).toBe(201);
        expect(acceptRes.body.success).toBe(true);

        const friendsU1 = await request(app.getHttpServer())
            .get('/social/friends')
            .set('authorization', `Bearer ${u1.access_token}`);
        expect(friendsU1.status).toBe(200);
        expect(friendsU1.body.length).toBe(1);
        expect(friendsU1.body[0].friend.id).toBe(u2.user.id);

        const msg1 = await request(app.getHttpServer())
            .post(`/social/friends/${u2.user.id}/messages`)
            .set('authorization', `Bearer ${u1.access_token}`)
            .send({ body: 'hello' });
        expect(msg1.status).toBe(201);
        expect(msg1.body.message.body).toBe('hello');

        const msg2 = await request(app.getHttpServer())
            .post(`/social/friends/${u1.user.id}/messages`)
            .set('authorization', `Bearer ${u2.access_token}`)
            .send({ body: 'hi back' });
        expect(msg2.status).toBe(201);

        const listMsgs = await request(app.getHttpServer())
            .get(`/social/friends/${u2.user.id}/messages?limit=50`)
            .set('authorization', `Bearer ${u1.access_token}`);
        expect(listMsgs.status).toBe(200);
        expect(listMsgs.body.friendship_id).toBeTruthy();
        expect(listMsgs.body.messages.length).toBeGreaterThanOrEqual(2);

        const remove = await request(app.getHttpServer())
            .delete(`/social/friends/${u2.user.id}`)
            .set('authorization', `Bearer ${u1.access_token}`);
        expect(remove.status).toBe(200);
        expect(remove.body.success).toBe(true);

        const sendAfterRemove = await request(app.getHttpServer())
            .post(`/social/friends/${u2.user.id}/messages`)
            .set('authorization', `Bearer ${u1.access_token}`)
            .send({ body: 'should fail' });
        expect(sendAfterRemove.status).toBe(400);
    });
});

