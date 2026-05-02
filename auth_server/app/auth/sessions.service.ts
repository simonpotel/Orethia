import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { CreateSessionInput, SessionRow } from '../types/session.type';

@Injectable()
export class SessionsService {
    constructor(private readonly db: DatabaseService) {}

    // crée une session appareil
    async create(input: CreateSessionInput): Promise<SessionRow> {
        const { rows } = await this.db.query(
            `INSERT INTO sessions (user_id, label, user_agent, ip_hash)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [input.user_id, input.label, input.user_agent, input.ip_hash]
        );
        return rows[0] as SessionRow;
    }

    // liste les sessions d'un utilisateur (gestion des appareils)
    async listForUser(userId: number): Promise<SessionRow[]> {
        const { rows } = await this.db.query(
            'SELECT * FROM sessions WHERE user_id = $1 ORDER BY last_seen_at DESC',
            [userId]
        );
        return rows as SessionRow[];
    }

    // supprime une session si elle appartient à l'utilisateur (cascade tokens)
    async deleteByIdForUser(sessionId: number, userId: number): Promise<boolean> {
        const { rowCount } = await this.db.query(
            'DELETE FROM sessions WHERE id = $1 AND user_id = $2',
            [sessionId, userId]
        );
        return (rowCount ?? 0) > 0;
    }

    // révoque toutes les sessions d'un utilisateur (déconnexion globale)
    async deleteAllForUser(userId: number): Promise<void> {
        await this.db.query('DELETE FROM sessions WHERE user_id = $1', [userId]);
    }

    // met à jour last_seen_at si plus vieux de 30 secondes (anti-amplification)
    async touch(sessionId: number): Promise<void> {
        await this.db.query(
            `UPDATE sessions
             SET last_seen_at = NOW()
             WHERE id = $1
               AND last_seen_at < (NOW() - INTERVAL '30 seconds')`,
            [sessionId]
        );
    }
}
