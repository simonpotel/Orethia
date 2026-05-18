import { AuthController } from '../../app/auth/auth.controller';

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

    let controller: AuthController;

    beforeEach(() => {
        jest.clearAllMocks();
        controller = new AuthController(authServiceMock as any);
    });

    it('extracts IP from x-forwarded-for and builds ip_hash', async () => {
        // ceci vérifie l’extraction des métadonnées de session
        const dto = {
            email: 'u1@b.com',
            pseudo: 'abc',
            password: 'Aa123456',
            device_label: 'dev1',
        };

        await controller.register(
            {
                headers: {
                    'x-forwarded-for': '1.2.3.4, 5.6.7.8',
                    'user-agent': 'ua_' + 'a'.repeat(600),
                },
            } as any,
            dto as any,
        );

        const [, meta] = authServiceMock.register.mock.calls[0];
        expect(meta.device_label).toBe('dev1');
        expect(meta.user_agent).toBe(('ua_' + 'a'.repeat(600)).slice(0, 512));
        expect(meta.ip_hash).toBeDefined();
        expect(typeof meta.ip_hash).toBe('string');
    });

    it('passes the raw token to listSessions', async () => {
        await controller.sessions({
            headers: { authorization: 'Bearer access_raw_token' },
        } as any);

        expect(authServiceMock.listSessions).toHaveBeenCalledWith('access_raw_token');
    });
});
