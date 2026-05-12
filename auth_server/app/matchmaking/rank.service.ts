import { Injectable, BadRequestException } from '@nestjs/common';
import { Rank, PlayerStats, MatchmakingPlayer } from './matchmaking.types';

@Injectable()
export class RankService {
    public static readonly ELO_THRESHOLDS = {
        [Rank.BRONZE]: 0,
        [Rank.SILVER]: 800,
        [Rank.GOLD]: 1200,
        [Rank.PLATINIUM]: 1650,
        [Rank.DIAMOND]: 2100,
        [Rank.CHAMPION]: 2600,
        [Rank.GRAND_CHAMPION]: 3300,
        [Rank.ORETHIAN_LEGEND]: 4500,
    };

    /**
     * Determines the rank of a player based on their Elo.
     */
    public getRankForElo(elo: number): Rank {
        if (elo >= RankService.ELO_THRESHOLDS[Rank.ORETHIAN_LEGEND]) return Rank.ORETHIAN_LEGEND;
        if (elo >= RankService.ELO_THRESHOLDS[Rank.GRAND_CHAMPION]) return Rank.GRAND_CHAMPION;
        if (elo >= RankService.ELO_THRESHOLDS[Rank.CHAMPION]) return Rank.CHAMPION;
        if (elo >= RankService.ELO_THRESHOLDS[Rank.DIAMOND]) return Rank.DIAMOND;
        if (elo >= RankService.ELO_THRESHOLDS[Rank.PLATINIUM]) return Rank.PLATINIUM;
        if (elo >= RankService.ELO_THRESHOLDS[Rank.GOLD]) return Rank.GOLD;
        if (elo >= RankService.ELO_THRESHOLDS[Rank.SILVER]) return Rank.SILVER;
        return Rank.BRONZE;
    }

    /**
     * Calculates and applies Elo decay for inactive players.
     * Decay applies if Elo >= 2100 (Diamond+) and no ranked game for 14 days.
     * -20 Elo per week inactive beyond the 14 days, until falling to 2099.
     * @param playerStats The player's stats
     * @param currentDate The current date to calculate inactivity from
     * @returns The updated Elo after decay, or the original Elo if no decay applies.
     */
    public calculateDecay(playerStats: PlayerStats, currentDate: Date = new Date()): number {
        if (playerStats.elo < RankService.ELO_THRESHOLDS[Rank.DIAMOND]) {
            return playerStats.elo; // No decay below Diamond
        }

        const msInDay = 1000 * 60 * 60 * 24;
        const msInactive = currentDate.getTime() - playerStats.lastRankedMatchDate.getTime();
        const daysInactive = Math.floor(msInactive / msInDay);

        if (daysInactive >= 14) {
            // Count weeks of decay (starting from the 14th day)
            // Example: 14-20 days = 1 week decay, 21-27 days = 2 weeks decay
            const decayWeeks = Math.floor((daysInactive - 7) / 7);
            
            if (decayWeeks > 0) {
                const eloLoss = decayWeeks * 20;
                const minDecayElo = RankService.ELO_THRESHOLDS[Rank.DIAMOND] - 1; // 2099
                return Math.max(playerStats.elo - eloLoss, minDecayElo);
            }
        }

        return playerStats.elo;
    }

    /**
     * Validates if a group of players can queue together based on Elo difference.
     * Max Elo difference between highest and lowest in a group is 400.
     * @param players The players in the premade group
     * @returns true if valid, throws an error otherwise.
     */
    public validatePremadeGroup(players: MatchmakingPlayer[]): boolean {
        if (!players || players.length === 0) {
            throw new BadRequestException('Group cannot be empty.');
        }

        if (players.length === 1) {
            return true;
        }

        let highestElo = players[0].elo;
        let lowestElo = players[0].elo;

        for (const player of players) {
            if (player.elo > highestElo) highestElo = player.elo;
            if (player.elo < lowestElo) lowestElo = player.elo;
        }

        const eloDiff = highestElo - lowestElo;
        if (eloDiff > 400) {
            throw new BadRequestException(`L'écart d'Elo dans le groupe (${eloDiff}) dépasse la limite autorisée de 400.`);
        }

        return true;
    }
}
