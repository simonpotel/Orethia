import { Injectable, Logger } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class MatchService {
    private readonly logger = new Logger(MatchService.name);

    constructor(private readonly databaseService: DatabaseService) {}

    async reportMatch(dto: any) {
        const { type, durationSeconds, players } = dto;
        
        // players in DTO should have { userId, result: 'win' | 'loss' }
        const records = [];

        for (const player of players) {
            const user = await this.databaseService.findUserById(player.userId);
            if (!user) continue;

            const eloBefore = user.elo || 0;
            let eloDelta = 0;

            if (type === 'ranked') {
                // Determine elo delta (simplified implementation, could be improved)
                if (player.result === 'win') {
                    eloDelta = 25; // standard win addition
                } else {
                    eloDelta = -25; // standard loss deduction
                }

                // Call updateUserMatchStats with the eloDelta
                await this.databaseService.updateUserMatchStats(
                    player.userId,
                    type,
                    player.result,
                    eloDelta,
                    durationSeconds || 0
                );
            } else {
                // Unranked update
                await this.databaseService.updateUserMatchStats(
                    player.userId,
                    type,
                    player.result,
                    0,
                    durationSeconds || 0
                );
            }

            const eloAfter = type === 'ranked' ? eloBefore + eloDelta : eloBefore;

            records.push({
                userId: player.userId,
                result: player.result,
                eloBefore: type === 'ranked' ? eloBefore : null,
                eloAfter: type === 'ranked' ? eloAfter : null,
            });
        }

        const matchId = await this.databaseService.createMatchRecord(
            type,
            durationSeconds || 0,
            records
        );

        this.logger.log(`Match ${matchId} reported. Duration: ${durationSeconds}s. Players: ${records.length}`);
        
        return { success: true, matchId };
    }
}
