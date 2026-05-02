import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { MatchRecord } from '../types/user.type';

@Injectable()
export class ProfileService {
    constructor(private readonly db: DatabaseService) {}

    // retourne le classement elo d'un utilisateur (count + 1 sur les elos supérieurs)
    async getUserRank(userId: number): Promise<number> {
        const { rows } = await this.db.query(
            'SELECT COUNT(*) + 1 AS rank FROM users WHERE elo > (SELECT elo FROM users WHERE id = $1)',
            [userId]
        );
        return rows.length === 0 ? 1 : Number(rows[0].rank);
    }

    // retourne les derniers matchs d'un utilisateur
    async getRecentMatches(userId: number, limit: number = 10): Promise<MatchRecord[]> {
        const lim = Math.max(1, Math.min(100, Math.floor(limit)));
        const { rows } = await this.db.query(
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

    // résumé profil (rang + matchs récents) utilisé pour la réponse auth
    async getProfileSummary(userId: number, recentLimit: number = 10) {
        const [rank, recent_matches] = await Promise.all([
            this.getUserRank(userId),
            this.getRecentMatches(userId, recentLimit),
        ]);
        return { rank, recent_matches };
    }
}
