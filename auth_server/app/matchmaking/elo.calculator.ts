import { Injectable } from '@nestjs/common';
import { MatchmakingPlayer, Rank } from './matchmaking.types';
import { RankService } from './rank.service';

@Injectable()
export class EloCalculator {
    public getKFactor(player: MatchmakingPlayer): number {
        if (player.totalMatches < 10) return 80;
        const elo = player.elo;
        if (elo < RankService.ELO_THRESHOLDS[Rank.GOLD]) return 50;
        if (elo < RankService.ELO_THRESHOLDS[Rank.DIAMOND]) return 40;
        if (elo < RankService.ELO_THRESHOLDS[Rank.GRAND_CHAMPION]) return 30;
        if (elo < RankService.ELO_THRESHOLDS[Rank.ORETHIAN_LEGEND]) return 20;
        return 10;
    }

    public calculateExpectedScore(eloA: number, eloB: number): number {
        return 1 / (1 + Math.pow(10, (eloB - eloA) / 400));
    }

    public calculateNewElo(player: MatchmakingPlayer, opponentElo: number, scoreReal: number): number {
        const kFactor = this.getKFactor(player);
        const expectedScore = this.calculateExpectedScore(player.elo, opponentElo);
        const newElo = Math.round(player.elo + kFactor * (scoreReal - expectedScore));
        return Math.max(0, newElo);
    }
}
