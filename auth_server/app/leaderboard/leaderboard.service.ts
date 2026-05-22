import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { DEFAULT_AVATAR } from '../constants/avatar-catalog';

@Injectable()
export class LeaderboardService implements OnModuleInit {
    private readonly logger = new Logger(LeaderboardService.name);

    constructor(private readonly db: DatabaseService) {}

    // rafraîchissement initial des vues matérialisées au démarrage
    async onModuleInit() {
        try {
            await this.refreshViews();
        } catch (err) {
            this.logger.error('Failed to refresh materialized views', err as Error);
        }
    }

    // rafraîchit les vues matérialisées du leaderboard
    async refreshViews(): Promise<void> {
        await this.db.query('REFRESH MATERIALIZED VIEW CONCURRENTLY leaderboard_ranked');
        await this.db.query('REFRESH MATERIALIZED VIEW CONCURRENTLY leaderboard_unranked');
    }

    // retourne le classement depuis la vue matérialisée
    async getLeaderboard(mode: 'ranked' | 'unranked', limit: number = 100) {
        const lim  = Math.max(1, Math.min(1000, Math.floor(limit)));
        const view = mode === 'ranked' ? 'leaderboard_ranked' : 'leaderboard_unranked';

        const { rows } = await this.db.query(
            `SELECT rank, user_id AS id, pseudo, COALESCE(avatar, $2) AS avatar, elo, wins, losses, playtime
             FROM ${view}
             ORDER BY rank ASC
             LIMIT $1`,
            [lim, DEFAULT_AVATAR]
        );

        return rows.map((r: any) => ({
            rank:     Number(r.rank),
            id:       Number(r.id),
            pseudo:   r.pseudo,
            avatar:   r.avatar,
            elo:      Number(r.elo),
            wins:     Number(r.wins),
            losses:   Number(r.losses),
            playtime: Number(r.playtime),
        }));
    }
}
