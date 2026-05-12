import { Injectable } from '@nestjs/common';
import { MatchmakingPlayer } from './matchmaking.types';
import { RankService } from './rank.service';
import { Rank } from './matchmaking.types';

@Injectable()
export class EloCalculator {
    /**
     * Determines the dynamic K-Factor for a player based on their total matches and current Elo.
     */
    public getKFactor(player: MatchmakingPlayer): number {
        // Placement matches
        if (player.totalMatches < 10) {
            return 80;
        }

        const elo = player.elo;

        // Dynamic K-factor based on Elo
        if (elo < RankService.ELO_THRESHOLDS[Rank.GOLD]) { // < 1200
            return 50;
        }
        if (elo < RankService.ELO_THRESHOLDS[Rank.DIAMOND]) { // < 2100
            return 40;
        }
        if (elo < RankService.ELO_THRESHOLDS[Rank.GRAND_CHAMPION]) { // < 3300
            return 30;
        }
        if (elo < RankService.ELO_THRESHOLDS[Rank.ORETHIAN_LEGEND]) { // < 4500
            return 20;
        }
        
        // Orethian Legend
        return 10;
    }

    /**
     * Calculates the expected win probability for Player A against Player B.
     * @param eloA Elo of Player A
     * @param eloB Elo of Player B
     * @returns Probability between 0 and 1
     */
    public calculateExpectedScore(eloA: number, eloB: number): number {
        return 1 / (1 + Math.pow(10, (eloB - eloA) / 400));
    }

    /**
     * Calculates the new Elo for a player after a match.
     * @param player The player to update
     * @param opponentElo The Elo of the opponent (or average opponent team Elo)
     * @param scoreReal The real score: 1 for win, 0 for loss, (0.5 for draw if applicable)
     * @returns The new rounded Elo
     */
    public calculateNewElo(player: MatchmakingPlayer, opponentElo: number, scoreReal: number): number {
        const kFactor = this.getKFactor(player);
        const expectedScore = this.calculateExpectedScore(player.elo, opponentElo);
        
        const rawNewElo = player.elo + kFactor * (scoreReal - expectedScore);
        const newElo = Math.round(rawNewElo);

        // Elo cannot fall below 0
        return Math.max(0, newElo);
    }
}
