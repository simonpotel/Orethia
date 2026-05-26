import { Injectable, Logger } from '@nestjs/common';
import { PoolClient } from 'pg';
import { DatabaseService } from '../database/database.service';
import { UsersService } from '../users/users.service';
import { EloCalculator } from '../matchmaking/elo.calculator';


type MatchPlayerRecord = {
    userId:    number;
    result:    'win' | 'loss';
    eloBefore: number | null;
    eloAfter:  number | null;
};

type MatchReportPlayer = {
    userId: number;
    result: 'win' | 'loss';
};

@Injectable()
export class MatchService {
    private readonly logger = new Logger(MatchService.name);

    constructor(
        private readonly db:           DatabaseService,
        private readonly usersService: UsersService,
        private readonly eloCalculator: EloCalculator,
    ) {}

    // applique un résultat ranked sur les stats d'un joueur
    private async incrementRankedStats(
        userId:          number,
        won:             boolean,
        eloDelta:        number,
        durationSeconds: number
    ): Promise<void> {
        const winCol = won ? 'ranked_wins' : 'ranked_losses';
        await this.db.query(
            `UPDATE users
             SET elo = elo + $1,
                 ranked_playtime = ranked_playtime + $2,
                 last_ranked_match_at = NOW(),
                 ${winCol} = ${winCol} + 1
             WHERE id = $3`,
            [eloDelta, durationSeconds, userId]
        );
    }

    // applique un résultat unranked sur les stats d'un joueur
    private async incrementUnrankedStats(
        userId:          number,
        won:             boolean,
        durationSeconds: number
    ): Promise<void> {
        const winCol = won ? 'unranked_wins' : 'unranked_losses';
        await this.db.query(
            `UPDATE users
             SET unranked_playtime = unranked_playtime + $1,
                 ${winCol} = ${winCol} + 1
             WHERE id = $2`,
            [durationSeconds, userId]
        );
    }

    // insère le match et ses joueurs dans une transaction
    private async insertMatchRecord(
        type:            'ranked' | 'unranked',
        durationSeconds: number,
        players:         MatchPlayerRecord[]
    ): Promise<number> {
        const client: PoolClient = await this.db.getClient();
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

    // calcule la variation d'elo pour un résultat ranked
    private computeEloDelta(user: any, opponentElo: number, won: boolean): number {
        const player = {
            userId: user.id.toString(),
            elo: user.elo,
            totalMatches: (user.ranked_wins || 0) + (user.ranked_losses || 0),
        };
        const scoreReal = won ? 1 : 0;
        const newElo = this.eloCalculator.calculateNewElo(player, opponentElo, scoreReal);
        return newElo - user.elo;
    }

    // moyenne des autres joueurs du match, calculee sur les ELO pre-match.
    private computeAverageOtherPlayerElo(usersById: Map<number, any>, currentUserId: number, fallbackElo: number): number {
        const otherUsers = Array.from(usersById.entries())
            .filter(([userId]) => userId !== currentUserId)
            .map(([, user]) => user);

        if (otherUsers.length === 0) return fallbackElo;

        const totalElo = otherUsers.reduce((sum, user) => sum + (user.elo || 0), 0);
        return totalElo / otherUsers.length;
    }

    // applique le résultat d'un joueur sur ses stats
    private async applyPlayerResult(
        userId:          number,
        type:            'ranked' | 'unranked',
        won:             boolean,
        eloDelta:        number,
        durationSeconds: number
    ): Promise<void> {
        if (type === 'ranked') {
            await this.incrementRankedStats(userId, won, eloDelta, durationSeconds);
        } else {
            await this.incrementUnrankedStats(userId, won, durationSeconds);
        }
    }

    // enregistre un match : maj des stats joueur + insertion de la trace
    async reportMatch(dto: any) {
        const { type, durationSeconds, players } = dto;
        const duration = durationSeconds || 0;

        // chaque player du dto a la forme { userId, result: 'win' | 'loss' }
        const records: MatchPlayerRecord[] = [];
        const matchPlayers: MatchReportPlayer[] = players || [];
        const usersById = new Map<number, any>();

        for (const player of matchPlayers) {
            const user = await this.usersService.findById(player.userId);
            if (user) usersById.set(player.userId, user);
        }
        
        for (const player of matchPlayers) {
            const user = usersById.get(player.userId);
            if (!user) continue;

            const won = player.result === 'win';
            const eloBefore = user.elo || 0;
            const opponentAvgElo = this.computeAverageOtherPlayerElo(usersById, player.userId, eloBefore);

            const eloDelta = type === 'ranked' ? this.computeEloDelta(user, opponentAvgElo, won) : 0;
            const eloAfter = type === 'ranked' ? Math.max(0, eloBefore + eloDelta) : eloBefore;

            await this.applyPlayerResult(player.userId, type, won, eloDelta, duration);

            records.push({
                userId: player.userId,
                result: player.result,
                eloBefore: type === 'ranked' ? eloBefore : null,
                eloAfter: type === 'ranked' ? eloAfter : null,
            });
        }

        const matchId = await this.insertMatchRecord(type, duration, records);

        this.logger.log(`Match ${matchId} reported. Duration: ${duration}s. Players: ${records.length}`);

        return { success: true, matchId };
    }
}
