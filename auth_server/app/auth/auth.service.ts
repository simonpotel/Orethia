import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import {
    verifyPassword,
    hashPassword,
    burnCredentialTiming,
    passwordRowHasArgon2Wrap,
} from '../utils/hashing';
import { User, SafeUser, AuthResult, SessionListItem } from '../types/user.type';
import { Token, ValidateResult } from '../types/token.type';
import { RegisterDto, LoginDto } from '../dto/auth.dto';
import { AuthRequestMeta } from '../types/session.type';

function parseIntSafe(
    raw: string | undefined,
    fallback: number,
    { min, max }: { min: number; max: number }
): number {
    const n = raw ? Number.parseInt(raw, 10) : fallback;
    if (!Number.isFinite(n) || Number.isNaN(n)) return fallback;
    if (n < min) return min;
    if (n > max) return max;
    return n;
}

const rawLockoutMax = process.env.AUTH_SERVER_LOCKOUT_MAX_ATTEMPTS;
const rawLockoutMs = process.env.AUTH_SERVER_LOCKOUT_MS;

if (!rawLockoutMax || !rawLockoutMs) {
    throw new Error('AUTH_SERVER_LOCKOUT_MAX_ATTEMPTS and AUTH_SERVER_LOCKOUT_MS must be defined in the environment.');
}

const LOCKOUT_MAX = parseIntSafe(rawLockoutMax, NaN, { min: 1, max: 50 });
const LOCKOUT_MS = parseIntSafe(rawLockoutMs, NaN, {
    min: 1000,
    max: 24 * 60 * 60 * 1000,
});

if (Number.isNaN(LOCKOUT_MAX) || Number.isNaN(LOCKOUT_MS)) {
    throw new Error('AUTH_SERVER_LOCKOUT_MAX_ATTEMPTS and AUTH_SERVER_LOCKOUT_MS must be valid numbers.');
}

const GAME_SERVER_HOST = process.env.GAME_SERVER_HOST;
const GAME_SERVER_PORT = process.env.GAME_SERVER_PORT;
const GAME_SERVER_SECURE = process.env.GAME_SERVER_SECURE;

if (!GAME_SERVER_HOST || !GAME_SERVER_PORT || !GAME_SERVER_SECURE) {
    throw new Error('GAME_SERVER_HOST, GAME_SERVER_PORT, and GAME_SERVER_SECURE must be defined in the environment.');
}

const GS_PORT = parseIntSafe(GAME_SERVER_PORT, NaN, { min: 1, max: 65535 });
if (Number.isNaN(GS_PORT)) {
    throw new Error('GAME_SERVER_PORT must be a valid number.');
}

@Injectable()
export class AuthService {
    constructor(private readonly db: DatabaseService) { }

    // register new user
    async register(dto: RegisterDto, meta: AuthRequestMeta): Promise<AuthResult> {
        const existing = await this.db.findUserByEmail(dto.email);
        if (existing) {
            await burnCredentialTiming();
            throw new BadRequestException('registration_failed');
        }

        const user = await this.db.createUser({
            email: dto.email,
            pseudo: dto.pseudo,
            password: dto.password,
        });

        const session = await this.db.createSession({
            user_id: user.id,
            label: meta.device_label,
            user_agent: meta.user_agent,
            ip_hash: meta.ip_hash,
        });

        const tokens = await this.createTokenPair(user.id, session.id);
        return await this.buildAuthResult(user, tokens);
    }

    // login existing user
    async login(dto: LoginDto, meta: AuthRequestMeta): Promise<AuthResult> {
        const user = await this.db.findUserByEmail(dto.email);
        if (!user) {
            await burnCredentialTiming();
            throw new UnauthorizedException('invalid credentials');
        }

        if (user.locked_until && new Date(user.locked_until) > new Date()) {
            throw new UnauthorizedException('invalid credentials');
        }

        const valid = await verifyPassword(dto.password, user.salt, user.password);
        if (!valid) {
            const n = await this.db.incrementFailedLogin(user.id);
            if (n >= LOCKOUT_MAX) {
                await this.db.setLockedUntil(user.id, new Date(Date.now() + LOCKOUT_MS));
            }
            throw new UnauthorizedException('invalid credentials');
        }

        await this.db.resetLockout(user.id);

        if (!passwordRowHasArgon2Wrap(user.password)) {
            const newHash = await hashPassword(dto.password, user.salt);
            await this.db.updateUserPassword(user.id, newHash);
        }

        const session = await this.db.createSession({
            user_id: user.id,
            label: meta.device_label,
            user_agent: meta.user_agent,
            ip_hash: meta.ip_hash,
        });

        const tokens = await this.createTokenPair(user.id, session.id);
        return await this.buildAuthResult(user, tokens);
    }

    // logout (revoke current session only)
    async logout(accessToken: string): Promise<{ success: boolean }> {
        const token = await this.db.findToken(accessToken);
        // strict: logout uniquement avec un token access (pas refresh)
        if (!token || token.type !== 'access') {
            throw new UnauthorizedException('invalid token');
        }
        await this.db.deleteSessionByIdForUser(token.session_id, token.user_id);
        return { success: true };
    }

    // validate token (for other services)
    async validate(accessToken: string): Promise<ValidateResult> {
        const token = await this.db.findToken(accessToken);
        if (!token || token.type !== 'access') {
            return { valid: false, user_id: 0, pseudo: '', session_id: 0, type: '', expires_at: new Date(0) };
        }

        const user = await this.db.findUserById(token.user_id);
        if (!user) {
            return { valid: false, user_id: 0, pseudo: '', session_id: 0, type: '', expires_at: new Date(0) };
        }

        await this.db.touchSession(token.session_id);
        return {
            valid: true,
            user_id: token.user_id,
            pseudo: user.pseudo,
            session_id: token.session_id,
            type: token.type,
            expires_at: token.expires_at,
        };
    }

    // refresh tokens using refresh token
    async refresh(refreshToken: string): Promise<AuthResult> {
        const token = await this.db.findToken(refreshToken);
        if (!token || token.type !== 'refresh') {
            throw new UnauthorizedException('invalid refresh token');
        }

        const user = await this.db.findUserById(token.user_id);
        if (!user) {
            throw new UnauthorizedException('user not found');
        }

        await this.db.deleteTokensBySessionId(token.session_id);
        await this.db.touchSession(token.session_id);

        const accessExpiry = new Date(Date.now() + 15 * 60 * 1000);
        const refreshExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

        const access = await this.db.createToken({
            user_id: user.id,
            session_id: token.session_id,
            type: 'access',
            expires_at: accessExpiry,
        });

        const refresh = await this.db.createToken({
            user_id: user.id,
            session_id: token.session_id,
            type: 'refresh',
            expires_at: refreshExpiry,
        });

        return await this.buildAuthResult(user, { access, refresh });
    }

    // list device sessions for current user
    async listSessions(accessToken: string): Promise<SessionListItem[]> {
        const token = await this.db.findToken(accessToken);
        if (!token || token.type !== 'access') {
            throw new UnauthorizedException('invalid token');
        }
        const rows = await this.db.listSessionsForUser(token.user_id);
        return rows.map((s) => ({
            id: s.id,
            label: s.label,
            user_agent: s.user_agent,
            created_at: s.created_at,
            last_seen_at: s.last_seen_at,
            current: s.id === token.session_id,
        }));
    }

    // revoke another device session
    async revokeSession(accessToken: string, targetSessionId: number): Promise<{ success: boolean }> {
        const token = await this.db.findToken(accessToken);
        if (!token || token.type !== 'access') {
            throw new UnauthorizedException('invalid token');
        }
        const ok = await this.db.deleteSessionByIdForUser(targetSessionId, token.user_id);
        if (!ok) {
            throw new BadRequestException('session_not_found');
        }
        return { success: true };
    }

    // logout everywhere
    async logoutAll(accessToken: string): Promise<{ success: boolean }> {
        const token = await this.db.findToken(accessToken);
        if (!token || token.type !== 'access') {
            throw new UnauthorizedException('invalid token');
        }
        await this.db.deleteAllSessionsForUser(token.user_id);
        return { success: true };
    }

    // create access and refresh token pair
    private async createTokenPair(
        userId: number,
        sessionId: number
    ): Promise<{ access: Token & { rawToken: string }; refresh: Token & { rawToken: string } }> {
        const accessExpiry = new Date(Date.now() + 15 * 60 * 1000);
        const refreshExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

        const access = await this.db.createToken({
            user_id: userId,
            session_id: sessionId,
            type: 'access',
            expires_at: accessExpiry,
        });

        const refresh = await this.db.createToken({
            user_id: userId,
            session_id: sessionId,
            type: 'refresh',
            expires_at: refreshExpiry,
        });

        return { access, refresh };
    }

    // build auth response
    private async buildAuthResult(
        user: User,
        tokens: { access: Token & { rawToken: string }; refresh: Token & { rawToken: string } }
    ): Promise<AuthResult> {
        const rank = await this.db.getUserRank(user.id);
        const recentMatches = await this.db.getUserRecentMatches(user.id, 10);

        return {
            user: {
                id: user.id,
                email: user.email,
                pseudo: user.pseudo,
                avatar: user.avatar,
                elo: user.elo,
                unranked_wins: user.unranked_wins,
                unranked_losses: user.unranked_losses,
                unranked_playtime: user.unranked_playtime,
                ranked_wins: user.ranked_wins,
                ranked_losses: user.ranked_losses,
                ranked_playtime: user.ranked_playtime,
                rank: rank,
                recent_matches: recentMatches,
                created_at: user.created_at,
            },
            access_token: tokens.access.rawToken,
            refresh_token: tokens.refresh.rawToken,
            game_server: {
                host: GAME_SERVER_HOST!,
                port: GS_PORT,
                secure: GAME_SERVER_SECURE === 'true',
            },
        };
    }
}
