import { Injectable } from '@nestjs/common';
import { Rank } from './matchmaking.types';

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
     * Diamond+ players lose 20 Elo per week of ranked inactivity beyond 14 days.
     * `lastRankedMatchAt` comes from the latest ranked match in the database.
     */
    public applyDecay(elo: number, lastRankedMatchAt: Date | null, currentDate: Date = new Date()): number {
        if (elo < RankService.ELO_THRESHOLDS[Rank.DIAMOND] || !lastRankedMatchAt) {
            return elo;
        }

        const msPerDay = 1000 * 60 * 60 * 24;
        const daysInactive = Math.floor((currentDate.getTime() - lastRankedMatchAt.getTime()) / msPerDay);

        if (daysInactive < 14) {
            return elo;
        }

        const decayWeeks = Math.floor((daysInactive - 14) / 7);
        if (decayWeeks <= 0) {
            return elo;
        }

        const minDecayElo = RankService.ELO_THRESHOLDS[Rank.DIAMOND] - 1;
        return Math.max(elo - decayWeeks * 20, minDecayElo);
    }
}
