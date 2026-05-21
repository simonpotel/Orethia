import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import {
    verifyPassword,
    hashPassword,
    burnCredentialTiming,
    passwordRowHasArgon2Wrap,
} from '../utils/hashing';
import { User, AuthResult, SafeUser, SessionListItem } from '../types/user.type';
import { Token, ValidateResult } from '../types/token.type';
import { RegisterDto, LoginDto } from '../dto/auth.dto';
import { AuthRequestMeta } from '../types/session.type';
import { UsersService } from '../users/users.service';
import { ProfileService } from '../profile/profile.service';
import { SessionsService } from './sessions.service';
import { TokensService } from './tokens.service';
import { DEFAULT_AVATAR, isKnownAvatar } from '../constants/avatar-catalog';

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
const rawLockoutMs  = process.env.AUTH_SERVER_LOCKOUT_MS;

if (!rawLockoutMax || !rawLockoutMs) {
    throw new Error('AUTH_SERVER_LOCKOUT_MAX_ATTEMPTS and AUTH_SERVER_LOCKOUT_MS must be defined in the environment.');
}

const LOCKOUT_MAX = parseIntSafe(rawLockoutMax, NaN, { min: 1, max: 50 });
const LOCKOUT_MS  = parseIntSafe(rawLockoutMs, NaN, {
    min: 1000,
    max: 24 * 60 * 60 * 1000,
});

if (Number.isNaN(LOCKOUT_MAX) || Number.isNaN(LOCKOUT_MS)) {
    throw new Error('AUTH_SERVER_LOCKOUT_MAX_ATTEMPTS and AUTH_SERVER_LOCKOUT_MS must be valid numbers.');
}

const GAME_SERVER_HOST   = process.env.GAME_SERVER_HOST;
const GAME_SERVER_PORT   = process.env.GAME_SERVER_PORT;
const GAME_SERVER_SECURE = process.env.GAME_SERVER_SECURE;

if (!GAME_SERVER_HOST || !GAME_SERVER_PORT || !GAME_SERVER_SECURE) {
    throw new Error('GAME_SERVER_HOST, GAME_SERVER_PORT, and GAME_SERVER_SECURE must be defined in the environment.');
}

const GS_PORT = parseIntSafe(GAME_SERVER_PORT, NaN, { min: 1, max: 65535 });
if (Number.isNaN(GS_PORT)) {
    throw new Error('GAME_SERVER_PORT must be a valid number.');
}

const ACCESS_TOKEN_TTL_MS  = 15 * 60 * 1000;
const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

type TokenPair = {
    access:  Token & { rawToken: string };
    refresh: Token & { rawToken: string };
};

@Injectable()
export class AuthService {
    constructor(
        private readonly usersService:    UsersService,
        private readonly sessionsService: SessionsService,
        private readonly tokensService:   TokensService,
        private readonly profileService:  ProfileService,
    ) {}

    async register(dto: RegisterDto, meta: AuthRequestMeta): Promise<AuthResult> {
        const existing = await this.usersService.findByEmail(dto.email);
        if (existing) {
            await burnCredentialTiming();
            throw new BadRequestException('registration_failed');
        }

        const user    = await this.usersService.create({
            email:    dto.email,
            pseudo:   dto.pseudo,
            password: dto.password,
        });
        const session = await this.sessionsService.create({
            user_id:    user.id,
            label:      meta.device_label,
            user_agent: meta.user_agent,
            ip_hash:    meta.ip_hash,
        });
        const tokens  = await this.issueTokenPair(user.id, session.id);
        return this.buildAuthResult(user, tokens);
    }

    async login(dto: LoginDto, meta: AuthRequestMeta): Promise<AuthResult> {
        const user = await this.usersService.findByEmail(dto.email);
        if (!user) {
            await burnCredentialTiming();
            throw new UnauthorizedException('invalid credentials');
        }

        if (this.isLocked(user)) {
            throw new UnauthorizedException('invalid credentials');
        }

        const valid = await verifyPassword(dto.password, user.salt, user.password);
        if (!valid) {
            await this.handleFailedLogin(user.id);
            throw new UnauthorizedException('invalid credentials');
        }

        await this.usersService.resetLockout(user.id);
        await this.maybeRehashPassword(user, dto.password);

        const session = await this.sessionsService.create({
            user_id:    user.id,
            label:      meta.device_label,
            user_agent: meta.user_agent,
            ip_hash:    meta.ip_hash,
        });
        const tokens  = await this.issueTokenPair(user.id, session.id);
        return this.buildAuthResult(user, tokens);
    }

    async logout(accessToken: string): Promise<{ success: boolean }> {
        const token = await this.requireAccessToken(accessToken);
        await this.sessionsService.deleteByIdForUser(token.session_id, token.user_id);
        return { success: true };
    }

    async logoutAll(accessToken: string): Promise<{ success: boolean }> {
        const token = await this.requireAccessToken(accessToken);
        await this.sessionsService.deleteAllForUser(token.user_id);
        return { success: true };
    }

    async revokeSession(accessToken: string, targetSessionId: number): Promise<{ success: boolean }> {
        const token = await this.requireAccessToken(accessToken);
        const ok    = await this.sessionsService.deleteByIdForUser(targetSessionId, token.user_id);
        if (!ok) {
            throw new BadRequestException('session_not_found');
        }
        return { success: true };
    }

    async validate(accessToken: string): Promise<ValidateResult> {
        if (process.env.ENV === 'dev' && accessToken.startsWith('dev:')) {
            const suffix = accessToken.slice(4).replace(/[^a-zA-Z0-9_-]/g, '') || 'default';
            const pseudo = `dev_${suffix}`;
            let user = await this.usersService.findByPseudo(pseudo);
            if (!user) {
                try {
                    user = await this.usersService.create({
                        email:    `${pseudo}@dev.local`,
                        pseudo,
                        password: 'dev',
                    });
                } catch (err: any) {
                    // 23505 = unique_violation: concurrent connection beat us to it
                    if (err?.code === '23505') {
                        user = await this.usersService.findByPseudo(pseudo);
                    } else {
                        throw err;
                    }
                }
            }
            if (!user) {
                return this.invalidValidateResult();
            }
            return {
                valid:      true,
                user_id:    user.id,
                pseudo:     user.pseudo,
                session_id: 0,
                type:       'access',
                expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000),
            };
        }
        const token = await this.tokensService.findByRaw(accessToken);
        if (!token || token.type !== 'access') {
            return this.invalidValidateResult();
        }

        const user = await this.usersService.findById(token.user_id);
        if (!user) {
            return this.invalidValidateResult();
        }

        await this.sessionsService.touch(token.session_id);
        return {
            valid:      true,
            user_id:    token.user_id,
            pseudo:     user.pseudo,
            session_id: token.session_id,
            type:       token.type,
            expires_at: token.expires_at,
        };
    }

    async refresh(refreshToken: string): Promise<AuthResult> {
        const token = await this.tokensService.findByRaw(refreshToken);
        if (!token || token.type !== 'refresh') {
            throw new UnauthorizedException('invalid refresh token');
        }

        const user = await this.usersService.findById(token.user_id);
        if (!user) {
            throw new UnauthorizedException('user not found');
        }

        // rotation : invalide tous les tokens de la session puis en réémet une paire
        await this.tokensService.deleteBySessionId(token.session_id);
        await this.sessionsService.touch(token.session_id);

        const tokens = await this.issueTokenPair(user.id, token.session_id);
        return this.buildAuthResult(user, tokens);
    }

    async listSessions(accessToken: string): Promise<SessionListItem[]> {
        const token = await this.requireAccessToken(accessToken);
        const rows  = await this.sessionsService.listForUser(token.user_id);
        return rows.map((s) => ({
            id:           s.id,
            label:        s.label,
            user_agent:   s.user_agent,
            created_at:   s.created_at,
            last_seen_at: s.last_seen_at,
            current:      s.id === token.session_id,
        }));
    }

    async updateAvatar(userId: number, avatar: string): Promise<SafeUser> {
        if (!isKnownAvatar(avatar)) {
            throw new BadRequestException('invalid_avatar');
        }
        const ownsAvatar = await this.usersService.ownsAvatar(userId, avatar);
        if (!ownsAvatar) {
            throw new BadRequestException('avatar_locked');
        }
        const user = await this.usersService.updateAvatar(userId, avatar);
        if (!user) {
            throw new UnauthorizedException('user not found');
        }
        return this.buildSafeUser(user);
    }

    async purchaseAvatar(userId: number, avatar: string): Promise<SafeUser> {
        if (!isKnownAvatar(avatar)) {
            throw new BadRequestException('invalid_avatar');
        }

        try {
            const user = await this.usersService.purchaseAvatar(userId, avatar);
            if (!user) {
                throw new UnauthorizedException('user not found');
            }
            return this.buildSafeUser(user);
        } catch (err) {
            if ((err as Error).message === 'not_enough_coins') {
                throw new BadRequestException('not_enough_coins');
            }
            throw err;
        }
    }

    // exige un access token valide, sinon 401
    private async requireAccessToken(accessToken: string): Promise<Token> {
        const token = await this.tokensService.findByRaw(accessToken);
        if (!token || token.type !== 'access') {
            throw new UnauthorizedException('invalid token');
        }
        return token;
    }

    // vrai si le compte est actuellement verrouillé
    private isLocked(user: User): boolean {
        return !!user.locked_until && new Date(user.locked_until) > new Date();
    }

    // incrémente le compteur d'échecs et verrouille au-delà du seuil
    private async handleFailedLogin(userId: number): Promise<void> {
        const n = await this.usersService.incrementFailedLogin(userId);
        if (n >= LOCKOUT_MAX) {
            await this.usersService.setLockedUntil(userId, new Date(Date.now() + LOCKOUT_MS));
        }
    }

    // re-hash transparent en cas de format obsolète (migration argon2)
    private async maybeRehashPassword(user: User, plain: string): Promise<void> {
        if (passwordRowHasArgon2Wrap(user.password)) return;
        const newHash = await hashPassword(plain, user.salt);
        await this.usersService.updatePassword(user.id, newHash);
    }

    // émet une paire access/refresh pour une session
    private async issueTokenPair(userId: number, sessionId: number): Promise<TokenPair> {
        const accessExpiry  = new Date(Date.now() + ACCESS_TOKEN_TTL_MS);
        const refreshExpiry = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);

        const access  = await this.tokensService.create({
            user_id:    userId,
            session_id: sessionId,
            type:       'access',
            expires_at: accessExpiry,
        });
        const refresh = await this.tokensService.create({
            user_id:    userId,
            session_id: sessionId,
            type:       'refresh',
            expires_at: refreshExpiry,
        });
        return { access, refresh };
    }

    // construit la version publique d'un utilisateur
    private async buildSafeUser(user: User): Promise<SafeUser> {
        const { rank, recent_matches } = await this.profileService.getProfileSummary(user.id, 10);
        const avatar = user.avatar ?? DEFAULT_AVATAR;
        if (!user.avatar) {
            await this.usersService.updateAvatar(user.id, DEFAULT_AVATAR);
        }
        await this.usersService.ensureAvatarOwned(user.id, DEFAULT_AVATAR);
        if (avatar !== DEFAULT_AVATAR) {
            await this.usersService.ensureAvatarOwned(user.id, avatar);
        }
        const ownedAvatarPaths = await this.usersService.listOwnedAvatars(user.id);

        return {
            id:                user.id,
            email:             user.email,
            pseudo:            user.pseudo,
            avatar:            avatar,
            coins:             user.coins,
            owned_avatar_paths: ownedAvatarPaths,
            elo:               user.elo,
            unranked_wins:     user.unranked_wins,
            unranked_losses:   user.unranked_losses,
            unranked_playtime: user.unranked_playtime,
            ranked_wins:       user.ranked_wins,
            ranked_losses:     user.ranked_losses,
            ranked_playtime:   user.ranked_playtime,
            rank:              rank,
            recent_matches:    recent_matches,
            last_ranked_match_at: user.last_ranked_match_at,
            created_at:        user.created_at,
        };
    }

    private async buildAuthResult(user: User, tokens: TokenPair): Promise<AuthResult> {
        return {
            user:          await this.buildSafeUser(user),
            access_token:  tokens.access.rawToken,
            refresh_token: tokens.refresh.rawToken,
            game_server: {
                host:   GAME_SERVER_HOST!,
                port:   GS_PORT,
                secure: GAME_SERVER_SECURE === 'true',
            },
        };
    }

    // résultat "invalid" canonique pour la validation de token
    private invalidValidateResult(): ValidateResult {
        return { valid: false, user_id: 0, pseudo: '', session_id: 0, type: '', expires_at: new Date(0) };
    }
}
