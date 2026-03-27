import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { createPool, Pool, RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import { User, CreateUserInput } from '../types/user.type';
import { Token, CreateTokenInput } from '../types/token.type';
import { CreateSessionInput, SessionRow } from '../types/session.type';
import { generateSalt, hashPassword, generateToken, hashToken } from '../utils/hashing';

const required_env = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'];
for (const key of required_env) {
    if (!process.env[key]) {
        throw new Error(`${key} environment variable is required`);
    }
}

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
    private pool: Pool;
    private cleanupInterval?: NodeJS.Timeout;

    constructor() {
        this.pool = createPool({
            host: process.env.DB_HOST,
            port: parseInt(process.env.DB_PORT || '3306', 10),
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            waitForConnections: true,
            connectionLimit: 10,
        });
    }

    // cleanup expired tokens on startup
    async onModuleInit() {
        await this.cleanupExpiredTokens();
        this.cleanupInterval = setInterval(() => this.cleanupExpiredTokens(), 60000);
        // évite de bloquer la fermeture du process pendant les tests
        this.cleanupInterval.unref?.();
    }

    async onModuleDestroy() {
        if (this.cleanupInterval) {
            clearInterval(this.cleanupInterval);
            this.cleanupInterval = undefined;
        }
        // ferme proprement le pool mysql pour éviter les open handles Jest
        if (this.pool) {
            await this.pool.end();
        }
    }

    // find user by email
    async findUserByEmail(email: string): Promise<User | null> {
        const [rows] = await this.pool.execute<RowDataPacket[]>(
            'SELECT * FROM users WHERE email = ?',
            [email]
        );
        if (rows.length === 0) return null;
        return this.normalizeUser(rows[0] as RowDataPacket);
    }

    // find user by id
    async findUserById(id: number): Promise<User | null> {
        const [rows] = await this.pool.execute<RowDataPacket[]>(
            'SELECT * FROM users WHERE id = ?',
            [id]
        );
        if (rows.length === 0) return null;
        return this.normalizeUser(rows[0] as RowDataPacket);
    }

    // normalize mysql row (lockout defaults for older drivers)
    private normalizeUser(row: RowDataPacket): User {
        return {
            ...row,
            failed_login_attempts: row.failed_login_attempts != null ? Number(row.failed_login_attempts) : 0,
            locked_until: row.locked_until ? new Date(row.locked_until as string | Date) : null,
        } as User;
    }

    // create new user
    async createUser(input: CreateUserInput): Promise<User> {
        const salt = generateSalt();
        const hashedPassword = await hashPassword(input.password, salt);

        const [result] = await this.pool.execute<ResultSetHeader>(
            'INSERT INTO users (email, pseudo, password, salt, failed_login_attempts) VALUES (?, ?, ?, ?, 0)',
            [input.email, input.pseudo, hashedPassword, salt]
        );

        const user = await this.findUserById(result.insertId);
        if (!user) throw new Error('failed to create user');
        return user;
    }

    // create device session
    async createSession(input: CreateSessionInput): Promise<SessionRow> {
        const [result] = await this.pool.execute<ResultSetHeader>(
            'INSERT INTO sessions (user_id, label, user_agent, ip_hash) VALUES (?, ?, ?, ?)',
            [input.user_id, input.label, input.user_agent, input.ip_hash]
        );
        const [rows] = await this.pool.execute<RowDataPacket[]>(
            'SELECT * FROM sessions WHERE id = ?',
            [result.insertId]
        );
        return rows[0] as SessionRow;
    }

    // create new token (stores hashed version)
    async createToken(input: CreateTokenInput): Promise<Token & { rawToken: string }> {
        const rawToken = generateToken();
        const hashedToken = hashToken(rawToken);

        const [result] = await this.pool.execute<ResultSetHeader>(
            'INSERT INTO tokens (user_id, session_id, token, type, expires_at) VALUES (?, ?, ?, ?, ?)',
            [input.user_id, input.session_id, hashedToken, input.type, input.expires_at]
        );

        const [rows] = await this.pool.execute<RowDataPacket[]>(
            'SELECT * FROM tokens WHERE id = ?',
            [result.insertId]
        );
        return { ...(rows[0] as Token), rawToken };
    }

    // find token by raw value (hashes before lookup)
    async findToken(rawToken: string): Promise<Token | null> {
        const hashedToken = hashToken(rawToken);
        const [rows] = await this.pool.execute<RowDataPacket[]>(
            'SELECT * FROM tokens WHERE token = ? AND expires_at > NOW()',
            [hashedToken]
        );
        return rows.length > 0 ? (rows[0] as Token) : null;
    }

    // revoke specific token
    async revokeToken(rawToken: string): Promise<boolean> {
        const hashedToken = hashToken(rawToken);
        const [result] = await this.pool.execute<ResultSetHeader>(
            'DELETE FROM tokens WHERE token = ?',
            [hashedToken]
        );
        return result.affectedRows > 0;
    }

    // delete expired tokens
    async cleanupExpiredTokens(): Promise<void> {
        await this.pool.execute('DELETE FROM tokens WHERE expires_at <= NOW()');
    }

    // delete tokens for one session (refresh rotation)
    async deleteTokensBySessionId(sessionId: number): Promise<void> {
        await this.pool.execute('DELETE FROM tokens WHERE session_id = ?', [sessionId]);
    }

    // delete one session if it belongs to user (cascade tokens)
    async deleteSessionByIdForUser(sessionId: number, userId: number): Promise<boolean> {
        const [result] = await this.pool.execute<ResultSetHeader>(
            'DELETE FROM sessions WHERE id = ? AND user_id = ?',
            [sessionId, userId]
        );
        return result.affectedRows > 0;
    }

    // revoke every session (logout-all)
    async deleteAllSessionsForUser(userId: number): Promise<void> {
        await this.pool.execute('DELETE FROM sessions WHERE user_id = ?', [userId]);
    }

    // list sessions for device management ui
    async listSessionsForUser(userId: number): Promise<SessionRow[]> {
        const [rows] = await this.pool.execute<RowDataPacket[]>(
            'SELECT * FROM sessions WHERE user_id = ? ORDER BY last_seen_at DESC',
            [userId]
        );
        return rows as SessionRow[];
    }

    // bump last_seen on successful validate
    async touchSession(sessionId: number): Promise<void> {
        // anti-amplification: avoid writing on every validate call
        // only update if the last_seen timestamp is older than 30 seconds
        await this.pool.execute(
            'UPDATE sessions SET last_seen_at = CURRENT_TIMESTAMP WHERE id = ? AND last_seen_at < (NOW() - INTERVAL 30 SECOND)',
            [sessionId]
        );
    }

    // lockout: increment after bad password
    async incrementFailedLogin(userId: number): Promise<number> {
        await this.pool.execute(
            'UPDATE users SET failed_login_attempts = failed_login_attempts + 1 WHERE id = ?',
            [userId]
        );
        const [rows] = await this.pool.execute<RowDataPacket[]>(
            'SELECT failed_login_attempts FROM users WHERE id = ?',
            [userId]
        );
        return Number((rows[0] as RowDataPacket).failed_login_attempts);
    }

    async setLockedUntil(userId: number, until: Date | null): Promise<void> {
        await this.pool.execute(
            'UPDATE users SET locked_until = ? WHERE id = ?',
            [until, userId]
        );
    }

    async resetLockout(userId: number): Promise<void> {
        await this.pool.execute(
            'UPDATE users SET failed_login_attempts = 0, locked_until = NULL WHERE id = ?',
            [userId]
        );
    }

    async updateUserPassword(userId: number, passwordHash: string): Promise<void> {
        await this.pool.execute(
            'UPDATE users SET password = ? WHERE id = ?',
            [passwordHash, userId]
        );
    }
}
