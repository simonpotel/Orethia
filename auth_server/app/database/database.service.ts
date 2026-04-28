import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { createPool, Pool, RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import { User, CreateUserInput } from '../types/user.type';
import { Token, CreateTokenInput } from '../types/token.type';
import { CreateSessionInput, SessionRow } from '../types/session.type';
import { generateSalt, hashPassword, generateToken, hashToken } from '../utils/hashing';
import { FriendshipRow, FriendshipStatus, FriendshipMessageRow } from '../types/friendship.type';

const required_env = ['DB_HOST', 'DB_PORT', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'];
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
            host: process.env.DB_HOST!,
            port: parseInt(process.env.DB_PORT!, 10),
            user: process.env.DB_USER!,
            password: process.env.DB_PASSWORD!,
            database: process.env.DB_NAME!,
            waitForConnections: true,
            connectionLimit: 10,
        });
    }

    // cleanup expired tokens on startup
    async onModuleInit() {
        await this.createLeaderboardCacheTable();
        await this.cleanupExpiredTokens();
        this.cleanupInterval = setInterval(() => this.cleanupExpiredTokens(), 60000);
        // évite de bloquer la fermeture du process pendant les tests
        this.cleanupInterval.unref?.();
        
        // Initial refresh of leaderboard cache
        try {
            await this.refreshLeaderboardCache('ranked');
            await this.refreshLeaderboardCache('unranked');
        } catch (err) {
            console.error('[Database] Failed to refresh leaderboard cache:', err);
        }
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

    // find user by pseudo
    async findUserByPseudo(pseudo: string): Promise<User | null> {
        const [rows] = await this.pool.execute<RowDataPacket[]>(
            'SELECT * FROM users WHERE pseudo = ?',
            [pseudo]
        );
        if (rows.length === 0) return null;
        return this.normalizeUser(rows[0] as RowDataPacket);
    }

    // search users by pseudo prefix for social add flow
    async searchUsersByPseudo(
        query: string,
        {
            excludeUserId,
            limit,
        }: { excludeUserId: number; limit: number }
    ): Promise<Array<Pick<User, 'id' | 'pseudo'>>> {
        const lim = Math.max(1, Math.min(20, Math.floor(limit || 10)));
        const searchPattern = `%${query}%`;
        
        // We use .query and inject lim directly because LIMIT ? is problematic in some mysql versions
        const [rows] = await this.pool.query<RowDataPacket[]>(
            `
            SELECT id, pseudo
            FROM users
            WHERE id <> ?
              AND pseudo LIKE ?
            ORDER BY pseudo ASC
            LIMIT ${lim}
            `,
            [excludeUserId, searchPattern]
        );

        return (rows as any[]).map((r) => ({ id: Number(r.id), pseudo: String(r.pseudo) }));
    }

    // normalize mysql row (lockout defaults for older drivers)
    private normalizeUser(row: RowDataPacket): User {
        return {
            ...row,
            elo: Number(row.elo),
            unranked_wins: Number(row.unranked_wins),
            unranked_losses: Number(row.unranked_losses),
            unranked_playtime: Number(row.unranked_playtime),
            ranked_wins: Number(row.ranked_wins),
            ranked_losses: Number(row.ranked_losses),
            ranked_playtime: Number(row.ranked_playtime),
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

    // social: get friendship row for a user pair
    async findFriendshipBetweenUsers(userId1: number, userId2: number): Promise<FriendshipRow | null> {
        const a = Math.min(userId1, userId2);
        const b = Math.max(userId1, userId2);
        const [rows] = await this.pool.execute<RowDataPacket[]>(
            'SELECT * FROM friendships WHERE user_a_id = ? AND user_b_id = ?',
            [a, b]
        );
        return rows.length > 0 ? (rows[0] as FriendshipRow) : null;
    }

    // social: create a friendship request (pending)
    async createFriendshipRequest(
        requesterId: number,
        targetUserId: number
    ): Promise<FriendshipRow> {
        const a = Math.min(requesterId, targetUserId);
        const b = Math.max(requesterId, targetUserId);

        const [result] = await this.pool.execute<ResultSetHeader>(
            'INSERT INTO friendships (user_a_id, user_b_id, status, requested_by) VALUES (?, ?, ?, ?)',
            [a, b, 'pending' satisfies FriendshipStatus, requesterId]
        );

        const [rows] = await this.pool.execute<RowDataPacket[]>(
            'SELECT * FROM friendships WHERE id = ?',
            [result.insertId]
        );
        return rows[0] as FriendshipRow;
    }

    // social: accept a pending request
    async acceptFriendship(userId1: number, userId2: number): Promise<boolean> {
        const a = Math.min(userId1, userId2);
        const b = Math.max(userId1, userId2);
        const [result] = await this.pool.execute<ResultSetHeader>(
            "UPDATE friendships SET status = 'accepted' WHERE user_a_id = ? AND user_b_id = ? AND status = 'pending'",
            [a, b]
        );
        return result.affectedRows > 0;
    }

    // social: delete friendship (any status)
    async deleteFriendship(userId1: number, userId2: number): Promise<boolean> {
        const a = Math.min(userId1, userId2);
        const b = Math.max(userId1, userId2);
        const [result] = await this.pool.execute<ResultSetHeader>(
            'DELETE FROM friendships WHERE user_a_id = ? AND user_b_id = ?',
            [a, b]
        );
        return result.affectedRows > 0;
    }

    // social: list accepted friends for user
    async listFriendsForUser(userId: number): Promise<Array<{ friendship: FriendshipRow; friend: Pick<User, 'id' | 'pseudo'> }>> {
        const [rows] = await this.pool.execute<RowDataPacket[]>(
            `
            SELECT
              f.*,
              u.id as friend_id,
              u.pseudo as friend_pseudo
            FROM friendships f
            JOIN users u
              ON u.id = CASE WHEN f.user_a_id = ? THEN f.user_b_id ELSE f.user_a_id END
            WHERE (f.user_a_id = ? OR f.user_b_id = ?)
              AND f.status = 'accepted'
            ORDER BY f.updated_at DESC
            `,
            [userId, userId, userId]
        );

        return (rows as any[]).map((r) => ({
            friendship: r as FriendshipRow,
            friend: { id: Number(r.friend_id), pseudo: String(r.friend_pseudo) },
        }));
    }

    // social: list pending requests (incoming + outgoing)
    async listPendingFriendRequestsForUser(userId: number): Promise<{
        incoming: Array<{ friendship: FriendshipRow; from: Pick<User, 'id' | 'pseudo'> }>;
        outgoing: Array<{ friendship: FriendshipRow; to: Pick<User, 'id' | 'pseudo'> }>;
    }> {
        const [incomingRows] = await this.pool.execute<RowDataPacket[]>(
            `
            SELECT f.*, u.id as from_id, u.pseudo as from_pseudo
            FROM friendships f
            JOIN users u ON u.id = f.requested_by
            WHERE (f.user_a_id = ? OR f.user_b_id = ?)
              AND f.status = 'pending'
              AND f.requested_by <> ?
            ORDER BY f.created_at DESC
            `,
            [userId, userId, userId]
        );

        const [outgoingRows] = await this.pool.execute<RowDataPacket[]>(
            `
            SELECT
              f.*,
              u.id as to_id,
              u.pseudo as to_pseudo
            FROM friendships f
            JOIN users u
              ON u.id = CASE WHEN f.user_a_id = ? THEN f.user_b_id ELSE f.user_a_id END
            WHERE (f.user_a_id = ? OR f.user_b_id = ?)
              AND f.status = 'pending'
              AND f.requested_by = ?
            ORDER BY f.created_at DESC
            `,
            [userId, userId, userId, userId]
        );

        return {
            incoming: (incomingRows as any[]).map((r) => ({
                friendship: r as FriendshipRow,
                from: { id: Number(r.from_id), pseudo: String(r.from_pseudo) },
            })),
            outgoing: (outgoingRows as any[]).map((r) => ({
                friendship: r as FriendshipRow,
                to: { id: Number(r.to_id), pseudo: String(r.to_pseudo) },
            })),
        };
    }

    // social: create message in a friendship
    async createFriendshipMessage(friendshipId: number, senderId: number, body: string): Promise<FriendshipMessageRow> {
        const [result] = await this.pool.execute<ResultSetHeader>(
            'INSERT INTO friendship_messages (friendship_id, sender_id, body) VALUES (?, ?, ?)',
            [friendshipId, senderId, body]
        );
        const [rows] = await this.pool.execute<RowDataPacket[]>(
            'SELECT * FROM friendship_messages WHERE id = ?',
            [result.insertId]
        );
        return rows[0] as FriendshipMessageRow;
    }

    // social: list messages for friendship (newest first)
    async listFriendshipMessages(
        friendshipId: number,
        { limit, beforeId }: { limit: number; beforeId?: number }
    ): Promise<Array<FriendshipMessageRow & { sender_pseudo: string }>> {
        const lim = Math.max(1, Math.min(200, Math.floor(limit)));
        const params: any[] = [friendshipId];
        let sql =
            `
            SELECT m.*, u.pseudo as sender_pseudo
            FROM friendship_messages m
            JOIN users u ON u.id = m.sender_id
            WHERE m.friendship_id = ?
            `;
        if (beforeId && Number.isFinite(beforeId)) {
            sql += ' AND m.id < ?';
            params.push(beforeId);
        }
        sql += ' ORDER BY m.id DESC LIMIT ?';
        params.push(lim);

        // mysql: certains drivers sont sensibles à LIMIT ? en prepared statements
        const [rows] = await this.pool.query<RowDataPacket[]>(sql, params);
        return rows as any[];
    }

    // social: get last read message id for a user in a friendship
    async getReadMarker(friendshipId: number, userId: number): Promise<number> {
        const [rows] = await this.pool.execute<RowDataPacket[]>(
            'SELECT last_read_message_id FROM friendship_read_markers WHERE friendship_id = ? AND user_id = ?',
            [friendshipId, userId]
        );
        return rows.length > 0 ? Number(rows[0].last_read_message_id) : 0;
    }

    // social: update last read message id for a user
    async upsertReadMarker(friendshipId: number, userId: number, lastReadMessageId: number): Promise<void> {
        await this.pool.execute(
            `
            INSERT INTO friendship_read_markers (friendship_id, user_id, last_read_message_id)
            VALUES (?, ?, ?)
            ON DUPLICATE KEY UPDATE last_read_message_id = GREATEST(last_read_message_id, ?)
            `,
            [friendshipId, userId, lastReadMessageId, lastReadMessageId]
        );
    }

    // social: count unread messages for a user in a friendship
    async countUnreadMessages(friendshipId: number, userId: number): Promise<number> {
        const lastReadId = await this.getReadMarker(friendshipId, userId);
        const [rows] = await this.pool.execute<RowDataPacket[]>(
            `
            SELECT COUNT(*) as count
            FROM friendship_messages
            WHERE friendship_id = ? AND id > ? AND sender_id <> ?
            `,
            [friendshipId, lastReadId, userId]
        );
        return Number(rows[0].count);
    }

    // matched: stats updates
    async updateUserMatchStats(
        userId: number,
        type: 'ranked' | 'unranked',
        result: 'win' | 'loss',
        eloDelta: number,
        durationSeconds: number = 0
    ): Promise<void> {
        let sql = 'UPDATE users SET ';
        const params: any[] = [];
        if (type === 'ranked') {
            sql += 'elo = elo + ?, ranked_playtime = ranked_playtime + ?, ';
            params.push(eloDelta, durationSeconds);
            if (result === 'win') {
                sql += 'ranked_wins = ranked_wins + 1 ';
            } else {
                sql += 'ranked_losses = ranked_losses + 1 ';
            }
        } else {
            sql += 'unranked_playtime = unranked_playtime + ?, ';
            params.push(durationSeconds);
            if (result === 'win') {
                sql += 'unranked_wins = unranked_wins + 1 ';
            } else {
                sql += 'unranked_losses = unranked_losses + 1 ';
            }
        }
        sql += 'WHERE id = ?';
        params.push(userId);
        
        await this.pool.execute(sql, params);
        
        // Refresh leaderboard cache after match stats update
        this.refreshLeaderboardCache(type).catch(err => {
            console.error(`Failed to refresh leaderboard cache for ${type}:`, err);
        });
    }
    
    // matched: match traceability
    async createMatchRecord(
        type: 'ranked' | 'unranked',
        durationSeconds: number,
        players: { userId: number; result: 'win' | 'loss'; eloBefore: number | null; eloAfter: number | null }[]
    ): Promise<number> {
        const connection = await this.pool.getConnection();
        try {
            await connection.beginTransaction();
            const [matchRes] = await connection.execute<ResultSetHeader>(
                'INSERT INTO matches (type, duration_seconds) VALUES (?, ?)',
                [type, durationSeconds]
            );
            const matchId = matchRes.insertId;
            
            for (const p of players) {
                await connection.execute(
                    'INSERT INTO match_players (match_id, user_id, result, elo_before, elo_after) VALUES (?, ?, ?, ?, ?)',
                    [matchId, p.userId, p.result, p.eloBefore, p.eloAfter]
                );
            }
            await connection.commit();
            return matchId;
        } catch (e) {
            await connection.rollback();
            throw e;
        } finally {
            connection.release();
        }
    }
    
    // stats: get rank
    async getUserRank(userId: number): Promise<number> {
        const [rows] = await this.pool.execute<RowDataPacket[]>(
            `SELECT COUNT(*) + 1 as \`rank\` FROM users WHERE elo > (SELECT elo FROM users WHERE id = ?)`,
            [userId]
        );
        if (rows.length === 0) return 1;
        return Number(rows[0].rank);
    }

    // stats: get recent matches
    async getUserRecentMatches(userId: number, limit: number = 10) {
        const lim = Math.max(1, Math.min(100, Math.floor(limit)));
        const [rows] = await this.pool.execute<RowDataPacket[]>(
            `
            SELECT m.id, m.type, m.duration_seconds, m.created_at,
                   mp.result, mp.elo_before, mp.elo_after
            FROM matches m
            JOIN match_players mp ON m.id = mp.match_id
            WHERE mp.user_id = ?
            ORDER BY m.created_at DESC
            LIMIT ${lim}
            `,
            [userId]
        );
        return rows.map(r => ({
            id: Number(r.id),
            type: r.type,
            duration_seconds: Number(r.duration_seconds),
            created_at: r.created_at,
            result: r.result,
            elo_before: r.elo_before,
            elo_after: r.elo_after,
        }));
    }

    // personalization: update avatar
    async updateUserAvatar(userId: number, avatar: string | null): Promise<void> {
        await this.pool.execute('UPDATE users SET avatar = ? WHERE id = ?', [avatar, userId]);
        
        // Refresh both caches because we don't know which one the user is in
        this.refreshLeaderboardCache('ranked').catch(() => {});
        this.refreshLeaderboardCache('unranked').catch(() => {});
    }

    // leaderboard
    async getLeaderboard(mode: 'ranked' | 'unranked', limit: number = 100) {
        const lim = Math.max(1, Math.min(1000, Math.floor(limit)));
        
        const [rows] = await this.pool.execute<RowDataPacket[]>(
            `SELECT \`rank\`, user_id as id, pseudo, avatar, elo, wins, losses, playtime 
             FROM leaderboard_cache 
             WHERE mode = ? 
             ORDER BY \`rank\` ASC 
             LIMIT ${lim}`,
            [mode]
        );
        
        return rows.map((r) => ({
            rank: Number(r.rank),
            id: Number(r.id),
            pseudo: r.pseudo,
            avatar: r.avatar,
            elo: Number(r.elo),
            wins: Number(r.wins),
            losses: Number(r.losses),
            playtime: Number(r.playtime),
        }));
    }

    private async createLeaderboardCacheTable() {
        await this.pool.execute(`
            CREATE TABLE IF NOT EXISTS leaderboard_cache (
                mode ENUM('ranked', 'unranked') NOT NULL,
                \`rank\` INT NOT NULL,
                user_id INT NOT NULL,
                pseudo VARCHAR(255) NOT NULL,
                avatar TEXT,
                elo INT NOT NULL,
                wins INT NOT NULL,
                losses INT NOT NULL,
                playtime INT NOT NULL,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                PRIMARY KEY (mode, \`rank\`),
                INDEX (mode)
            )
        `);
    }

    async refreshLeaderboardCache(mode: 'ranked' | 'unranked') {
        const connection = await this.pool.getConnection();
        try {
            await connection.beginTransaction();
            
            // Clear current cache for this mode
            await connection.execute('DELETE FROM leaderboard_cache WHERE mode = ?', [mode]);
            
            // Insert fresh data
            // We use 1000 as a reasonable limit for the "materialized view"
            let selectSql = '';
            if (mode === 'ranked') {
                selectSql = `
                    SELECT 
                        'ranked' as mode,
                        ROW_NUMBER() OVER (ORDER BY elo DESC, ranked_wins DESC) as \`rank\`,
                        id as user_id,
                        pseudo,
                        avatar,
                        elo,
                        ranked_wins as wins,
                        ranked_losses as losses,
                        ranked_playtime as playtime
                    FROM users
                    LIMIT 1000
                `;
            } else {
                selectSql = `
                    SELECT 
                        'unranked' as mode,
                        ROW_NUMBER() OVER (ORDER BY unranked_wins DESC, elo DESC) as \`rank\`,
                        id as user_id,
                        pseudo,
                        avatar,
                        elo,
                        unranked_wins as wins,
                        unranked_losses as losses,
                        unranked_playtime as playtime
                    FROM users
                    LIMIT 1000
                `;
            }
            
            await connection.query(`
                INSERT INTO leaderboard_cache (mode, \`rank\`, user_id, pseudo, avatar, elo, wins, losses, playtime)
                ${selectSql}
            `);
            
            await connection.commit();
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }
    }
}
