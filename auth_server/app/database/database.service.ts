import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { Pool, PoolClient, QueryResult, QueryResultRow } from 'pg';
import { User, CreateUserInput } from '../types/user.type';
import { Token, CreateTokenInput } from '../types/token.type';
import { CreateSessionInput, SessionRow } from '../types/session.type';
import { generateSalt, hashPassword, generateToken, hashToken } from '../utils/hashing';
import { FriendshipRow, FriendshipStatus, FriendshipMessageRow } from '../types/friendship.type';

// variables d'environnement requises au démarrage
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
        this.pool = new Pool({
            host:     process.env.DB_HOST!,
            port:     parseInt(process.env.DB_PORT!, 10),
            user:     process.env.DB_USER!,
            password: process.env.DB_PASSWORD!,
            database: process.env.DB_NAME!,
            max:      10,
        });
    }

    // nettoyage des tokens expirés au démarrage + intervalle
    async onModuleInit() {
        await this.cleanupExpiredTokens();
        this.cleanupInterval = setInterval(() => this.cleanupExpiredTokens(), 60_000);
        // évite de bloquer la fermeture du process pendant les tests
        this.cleanupInterval.unref?.();

        // rafraîchissement initial des vues matérialisées
        try {
            await this.pool.query('REFRESH MATERIALIZED VIEW CONCURRENTLY leaderboard_ranked');
            await this.pool.query('REFRESH MATERIALIZED VIEW CONCURRENTLY leaderboard_unranked');
        } catch (err) {
            console.error('[database] impossible de rafraîchir les vues matérialisées :', err);
        }
    }

    async onModuleDestroy() {
        if (this.cleanupInterval) {
            clearInterval(this.cleanupInterval);
            this.cleanupInterval = undefined;
        }
        // ferme proprement le pool pour éviter les open handles jest
        if (this.pool) {
            await this.pool.end();
        }
    }

    // utilitaire interne : exécute une requête sur le pool
    private async query<T extends QueryResultRow = any>(sql: string, params?: any[]): Promise<QueryResult<T>> {
        return this.pool.query<T>(sql, params);
    }

    // recherche un utilisateur par email
    async findUserByEmail(email: string): Promise<User | null> {
        const { rows } = await this.query('SELECT * FROM users WHERE email = $1', [email]);
        return rows.length === 0 ? null : this.normalizeUser(rows[0]);
    }

    // recherche un utilisateur par id
    async findUserById(id: number): Promise<User | null> {
        const { rows } = await this.query('SELECT * FROM users WHERE id = $1', [id]);
        return rows.length === 0 ? null : this.normalizeUser(rows[0]);
    }

    // recherche un utilisateur par pseudo
    async findUserByPseudo(pseudo: string): Promise<User | null> {
        const { rows } = await this.query('SELECT * FROM users WHERE pseudo = $1', [pseudo]);
        return rows.length === 0 ? null : this.normalizeUser(rows[0]);
    }

    // recherche des utilisateurs par préfixe de pseudo (social – ajout d'ami)
    async searchUsersByPseudo(
        query: string,
        { excludeUserId, limit }: { excludeUserId: number; limit: number }
    ): Promise<Array<Pick<User, 'id' | 'pseudo'>>> {
        const lim = Math.max(1, Math.min(20, Math.floor(limit || 10)));
        const { rows } = await this.pool.query(
            `SELECT id, pseudo
             FROM users
             WHERE id <> $1
               AND pseudo ILIKE $2
             ORDER BY pseudo ASC
             LIMIT $3`,
            [excludeUserId, `%${query}%`, lim]
        );
        return rows.map((r: any) => ({ id: Number(r.id), pseudo: String(r.pseudo) }));
    }

    // normalise les champs numériques issus de pg (retournés en string ou number selon le type)
    private normalizeUser(row: any): User {
        return {
            ...row,
            elo:                   Number(row.elo),
            unranked_wins:         Number(row.unranked_wins),
            unranked_losses:       Number(row.unranked_losses),
            unranked_playtime:     Number(row.unranked_playtime),
            ranked_wins:           Number(row.ranked_wins),
            ranked_losses:         Number(row.ranked_losses),
            ranked_playtime:       Number(row.ranked_playtime),
            failed_login_attempts: row.failed_login_attempts != null ? Number(row.failed_login_attempts) : 0,
            locked_until:          row.locked_until ? new Date(row.locked_until) : null,
        } as User;
    }

    // création d'un nouvel utilisateur
    async createUser(input: CreateUserInput): Promise<User> {
        const salt = generateSalt();
        const hashedPassword = await hashPassword(input.password, salt);

        const { rows } = await this.query(
            `INSERT INTO users (email, pseudo, password, salt, failed_login_attempts)
             VALUES ($1, $2, $3, $4, 0)
             RETURNING *`,
            [input.email, input.pseudo, hashedPassword, salt]
        );
        return this.normalizeUser(rows[0]);
    }

    // crée une session appareil
    async createSession(input: CreateSessionInput): Promise<SessionRow> {
        const { rows } = await this.query(
            `INSERT INTO sessions (user_id, label, user_agent, ip_hash)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [input.user_id, input.label, input.user_agent, input.ip_hash]
        );
        return rows[0] as SessionRow;
    }

    // liste les sessions d'un utilisateur (gestion des appareils)
    async listSessionsForUser(userId: number): Promise<SessionRow[]> {
        const { rows } = await this.query(
            'SELECT * FROM sessions WHERE user_id = $1 ORDER BY last_seen_at DESC',
            [userId]
        );
        return rows as SessionRow[];
    }

    // supprime une session si elle appartient à l'utilisateur (cascade tokens)
    async deleteSessionByIdForUser(sessionId: number, userId: number): Promise<boolean> {
        const { rowCount } = await this.query(
            'DELETE FROM sessions WHERE id = $1 AND user_id = $2',
            [sessionId, userId]
        );
        return (rowCount ?? 0) > 0;
    }

    // révoque toutes les sessions d'un utilisateur (déconnexion globale)
    async deleteAllSessionsForUser(userId: number): Promise<void> {
        await this.query('DELETE FROM sessions WHERE user_id = $1', [userId]);
    }

    // met à jour last_seen_at si plus vieux de 30 secondes (anti-amplification)
    async touchSession(sessionId: number): Promise<void> {
        await this.query(
            `UPDATE sessions
             SET last_seen_at = NOW()
             WHERE id = $1
               AND last_seen_at < (NOW() - INTERVAL '30 seconds')`,
            [sessionId]
        );
    }

    // crée un nouveau token (stocke le hash)
    async createToken(input: CreateTokenInput): Promise<Token & { rawToken: string }> {
        const rawToken    = generateToken();
        const hashedToken = hashToken(rawToken);

        const { rows } = await this.query(
            `INSERT INTO tokens (user_id, session_id, token, type, expires_at)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING *`,
            [input.user_id, input.session_id, hashedToken, input.type, input.expires_at]
        );
        return { ...(rows[0] as Token), rawToken };
    }

    // recherche un token valide par valeur brute (hache avant la requête)
    async findToken(rawToken: string): Promise<Token | null> {
        const hashedToken = hashToken(rawToken);
        const { rows } = await this.query(
            'SELECT * FROM tokens WHERE token = $1 AND expires_at > NOW()',
            [hashedToken]
        );
        return rows.length > 0 ? (rows[0] as Token) : null;
    }

    // révoque un token spécifique
    async revokeToken(rawToken: string): Promise<boolean> {
        const hashedToken = hashToken(rawToken);
        const { rowCount } = await this.query(
            'DELETE FROM tokens WHERE token = $1',
            [hashedToken]
        );
        return (rowCount ?? 0) > 0;
    }

    // supprime les tokens expirés
    async cleanupExpiredTokens(): Promise<void> {
        await this.query('DELETE FROM tokens WHERE expires_at <= NOW()');
    }

    // supprime tous les tokens d'une session (rotation refresh)
    async deleteTokensBySessionId(sessionId: number): Promise<void> {
        await this.query('DELETE FROM tokens WHERE session_id = $1', [sessionId]);
    }

    // incrémente le compteur d'échecs de connexion
    async incrementFailedLogin(userId: number): Promise<number> {
        const { rows } = await this.query(
            `UPDATE users
             SET failed_login_attempts = failed_login_attempts + 1
             WHERE id = $1
             RETURNING failed_login_attempts`,
            [userId]
        );
        return Number(rows[0].failed_login_attempts);
    }

    async setLockedUntil(userId: number, until: Date | null): Promise<void> {
        await this.query('UPDATE users SET locked_until = $1 WHERE id = $2', [until, userId]);
    }

    async resetLockout(userId: number): Promise<void> {
        await this.query(
            'UPDATE users SET failed_login_attempts = 0, locked_until = NULL WHERE id = $1',
            [userId]
        );
    }

    async updateUserPassword(userId: number, passwordHash: string): Promise<void> {
        await this.query('UPDATE users SET password = $1 WHERE id = $2', [passwordHash, userId]);
    }

    // récupère la ligne d'amitié entre deux utilisateurs
    async findFriendshipBetweenUsers(userId1: number, userId2: number): Promise<FriendshipRow | null> {
        const a = Math.min(userId1, userId2);
        const b = Math.max(userId1, userId2);
        const { rows } = await this.query(
            'SELECT * FROM friendships WHERE user_a_id = $1 AND user_b_id = $2',
            [a, b]
        );
        return rows.length > 0 ? (rows[0] as FriendshipRow) : null;
    }

    // crée une demande d'amitié (statut pending)
    async createFriendshipRequest(requesterId: number, targetUserId: number): Promise<FriendshipRow> {
        const a = Math.min(requesterId, targetUserId);
        const b = Math.max(requesterId, targetUserId);
        const { rows } = await this.query(
            `INSERT INTO friendships (user_a_id, user_b_id, status, requested_by)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [a, b, 'pending' satisfies FriendshipStatus, requesterId]
        );
        return rows[0] as FriendshipRow;
    }

    // accepte une demande d'amitié en attente
    async acceptFriendship(userId1: number, userId2: number): Promise<boolean> {
        const a = Math.min(userId1, userId2);
        const b = Math.max(userId1, userId2);
        const { rowCount } = await this.query(
            `UPDATE friendships
             SET status = 'accepted'
             WHERE user_a_id = $1 AND user_b_id = $2 AND status = 'pending'`,
            [a, b]
        );
        return (rowCount ?? 0) > 0;
    }

    // supprime une amitié (quel que soit le statut)
    async deleteFriendship(userId1: number, userId2: number): Promise<boolean> {
        const a = Math.min(userId1, userId2);
        const b = Math.max(userId1, userId2);
        const { rowCount } = await this.query(
            'DELETE FROM friendships WHERE user_a_id = $1 AND user_b_id = $2',
            [a, b]
        );
        return (rowCount ?? 0) > 0;
    }

    // liste les amis acceptés d'un utilisateur
    async listFriendsForUser(userId: number): Promise<Array<{ friendship: FriendshipRow; friend: Pick<User, 'id' | 'pseudo'> }>> {
        const { rows } = await this.query(
            `SELECT
               f.*,
               u.id   AS friend_id,
               u.pseudo AS friend_pseudo
             FROM friendships f
             JOIN users u
               ON u.id = CASE WHEN f.user_a_id = $1 THEN f.user_b_id ELSE f.user_a_id END
             WHERE (f.user_a_id = $1 OR f.user_b_id = $1)
               AND f.status = 'accepted'
             ORDER BY f.updated_at DESC`,
            [userId]
        );
        return rows.map((r: any) => ({
            friendship: r as FriendshipRow,
            friend: { id: Number(r.friend_id), pseudo: String(r.friend_pseudo) },
        }));
    }

    // liste les demandes en attente (entrantes + sortantes)
    async listPendingFriendRequestsForUser(userId: number): Promise<{
        incoming: Array<{ friendship: FriendshipRow; from: Pick<User, 'id' | 'pseudo'> }>;
        outgoing: Array<{ friendship: FriendshipRow; to:   Pick<User, 'id' | 'pseudo'> }>;
    }> {
        const { rows: incomingRows } = await this.query(
            `SELECT f.*, u.id AS from_id, u.pseudo AS from_pseudo
             FROM friendships f
             JOIN users u ON u.id = f.requested_by
             WHERE (f.user_a_id = $1 OR f.user_b_id = $1)
               AND f.status = 'pending'
               AND f.requested_by <> $1
             ORDER BY f.created_at DESC`,
            [userId]
        );

        const { rows: outgoingRows } = await this.query(
            `SELECT
               f.*,
               u.id     AS to_id,
               u.pseudo AS to_pseudo
             FROM friendships f
             JOIN users u
               ON u.id = CASE WHEN f.user_a_id = $1 THEN f.user_b_id ELSE f.user_a_id END
             WHERE (f.user_a_id = $1 OR f.user_b_id = $1)
               AND f.status = 'pending'
               AND f.requested_by = $1
             ORDER BY f.created_at DESC`,
            [userId]
        );

        return {
            incoming: incomingRows.map((r: any) => ({
                friendship: r as FriendshipRow,
                from: { id: Number(r.from_id), pseudo: String(r.from_pseudo) },
            })),
            outgoing: outgoingRows.map((r: any) => ({
                friendship: r as FriendshipRow,
                to: { id: Number(r.to_id), pseudo: String(r.to_pseudo) },
            })),
        };
    }

    // crée un message dans une amitié
    async createFriendshipMessage(friendshipId: number, senderId: number, body: string): Promise<FriendshipMessageRow> {
        const { rows } = await this.query(
            `INSERT INTO friendship_messages (friendship_id, sender_id, body)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [friendshipId, senderId, body]
        );
        return rows[0] as FriendshipMessageRow;
    }

    // liste les messages d'une amitié (du plus récent au plus ancien)
    async listFriendshipMessages(
        friendshipId: number,
        { limit, beforeId }: { limit: number; beforeId?: number }
    ): Promise<Array<FriendshipMessageRow & { sender_pseudo: string }>> {
        const lim = Math.max(1, Math.min(200, Math.floor(limit)));
        const params: any[] = [friendshipId];
        let sql = `
            SELECT m.*, u.pseudo AS sender_pseudo
            FROM friendship_messages m
            JOIN users u ON u.id = m.sender_id
            WHERE m.friendship_id = $1`;

        if (beforeId && Number.isFinite(beforeId)) {
            params.push(beforeId);
            sql += ` AND m.id < $${params.length}`;
        }
        params.push(lim);
        sql += ` ORDER BY m.id DESC LIMIT $${params.length}`;

        const { rows } = await this.pool.query(sql, params);
        return rows as any[];
    }

    // récupère le marqueur de lecture d'un utilisateur dans une amitié
    async getReadMarker(friendshipId: number, userId: number): Promise<number> {
        const { rows } = await this.query(
            'SELECT last_read_message_id FROM friendship_read_markers WHERE friendship_id = $1 AND user_id = $2',
            [friendshipId, userId]
        );
        return rows.length > 0 ? Number(rows[0].last_read_message_id) : 0;
    }

    // met à jour le marqueur de lecture (upsert)
    async upsertReadMarker(friendshipId: number, userId: number, lastReadMessageId: number): Promise<void> {
        await this.query(
            `INSERT INTO friendship_read_markers (friendship_id, user_id, last_read_message_id)
             VALUES ($1, $2, $3)
             ON CONFLICT (friendship_id, user_id)
             DO UPDATE SET last_read_message_id = GREATEST(friendship_read_markers.last_read_message_id, EXCLUDED.last_read_message_id)`,
            [friendshipId, userId, lastReadMessageId]
        );
    }

    // compte les messages non lus d'un utilisateur dans une amitié
    async countUnreadMessages(friendshipId: number, userId: number): Promise<number> {
        const lastReadId = await this.getReadMarker(friendshipId, userId);
        const { rows } = await this.query(
            `SELECT COUNT(*) AS count
             FROM friendship_messages
             WHERE friendship_id = $1 AND id > $2 AND sender_id <> $3`,
            [friendshipId, lastReadId, userId]
        );
        return Number(rows[0].count);
    }

    // met à jour les statistiques d'un joueur après un match
    async updateUserMatchStats(
        userId:          number,
        type:            'ranked' | 'unranked',
        result:          'win' | 'loss',
        eloDelta:        number,
        durationSeconds: number = 0
    ): Promise<void> {
        let sql    = 'UPDATE users SET ';
        const params: any[] = [];

        if (type === 'ranked') {
            params.push(eloDelta, durationSeconds);
            sql += `elo = elo + $1, ranked_playtime = ranked_playtime + $2, `;
            sql += result === 'win'
                ? 'ranked_wins = ranked_wins + 1 '
                : 'ranked_losses = ranked_losses + 1 ';
        } else {
            params.push(durationSeconds);
            sql += `unranked_playtime = unranked_playtime + $1, `;
            sql += result === 'win'
                ? 'unranked_wins = unranked_wins + 1 '
                : 'unranked_losses = unranked_losses + 1 ';
        }
        params.push(userId);
        sql += `WHERE id = $${params.length}`;

        await this.query(sql, params);
        // le trigger postgresql rafraîchit automatiquement les vues matérialisées
    }

    // enregistre un match avec ses joueurs (traçabilité)
    async createMatchRecord(
        type:            'ranked' | 'unranked',
        durationSeconds: number,
        players:         { userId: number; result: 'win' | 'loss'; eloBefore: number | null; eloAfter: number | null }[]
    ): Promise<number> {
        const client: PoolClient = await this.pool.connect();
        try {
            await client.query('BEGIN');

            const { rows } = await client.query(
                'INSERT INTO matches (type, duration_seconds) VALUES ($1, $2) RETURNING id',
                [type, durationSeconds]
            );
            const matchId: number = Number(rows[0].id);

            for (const p of players) {
                await client.query(
                    'INSERT INTO match_players (match_id, user_id, result, elo_before, elo_after) VALUES ($1, $2, $3, $4, $5)',
                    [matchId, p.userId, p.result, p.eloBefore, p.eloAfter]
                );
            }

            await client.query('COMMIT');
            return matchId;
        } catch (e) {
            await client.query('ROLLBACK');
            throw e;
        } finally {
            client.release();
        }
    }

    // retourne le classement elo d'un utilisateur
    async getUserRank(userId: number): Promise<number> {
        const { rows } = await this.query(
            'SELECT COUNT(*) + 1 AS rank FROM users WHERE elo > (SELECT elo FROM users WHERE id = $1)',
            [userId]
        );
        return rows.length === 0 ? 1 : Number(rows[0].rank);
    }

    // retourne les derniers matchs d'un utilisateur
    async getUserRecentMatches(userId: number, limit: number = 10) {
        const lim = Math.max(1, Math.min(100, Math.floor(limit)));
        const { rows } = await this.pool.query(
            `SELECT m.id, m.type, m.duration_seconds, m.created_at,
                    mp.result, mp.elo_before, mp.elo_after
             FROM matches m
             JOIN match_players mp ON m.id = mp.match_id
             WHERE mp.user_id = $1
             ORDER BY m.created_at DESC
             LIMIT $2`,
            [userId, lim]
        );
        return rows.map((r: any) => ({
            id:               Number(r.id),
            type:             r.type,
            duration_seconds: Number(r.duration_seconds),
            created_at:       r.created_at,
            result:           r.result,
            elo_before:       r.elo_before,
            elo_after:        r.elo_after,
        }));
    }

    // met à jour l'avatar d'un utilisateur
    async updateUserAvatar(userId: number, avatar: string | null): Promise<void> {
        await this.query('UPDATE users SET avatar = $1 WHERE id = $2', [avatar, userId]);
        // le trigger postgresql rafraîchit automatiquement les vues matérialisées
    }

    // retourne le classement depuis la vue matérialisée
    async getLeaderboard(mode: 'ranked' | 'unranked', limit: number = 100) {
        const lim  = Math.max(1, Math.min(1000, Math.floor(limit)));
        const view = mode === 'ranked' ? 'leaderboard_ranked' : 'leaderboard_unranked';

        const { rows } = await this.pool.query(
            `SELECT rank, user_id AS id, pseudo, avatar, elo, wins, losses, playtime
             FROM ${view}
             ORDER BY rank ASC
             LIMIT $1`,
            [lim]
        );

        return rows.map((r: any) => ({
            rank:    Number(r.rank),
            id:      Number(r.id),
            pseudo:  r.pseudo,
            avatar:  r.avatar,
            elo:     Number(r.elo),
            wins:    Number(r.wins),
            losses:  Number(r.losses),
            playtime: Number(r.playtime),
        }));
    }
}
