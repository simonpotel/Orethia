export enum Rank {
    BRONZE = 'BRONZE',
    SILVER = 'SILVER',
    GOLD = 'GOLD',
    PLATINIUM = 'PLATINIUM',
    DIAMOND = 'DIAMOND',
    CHAMPION = 'CHAMPION',
    GRAND_CHAMPION = 'GRAND_CHAMPION',
    ORETHIAN_LEGEND = 'ORETHIAN_LEGEND',
}

export interface PlayerStats {
    userId: string;
    elo: number;
    totalMatches: number; // to check if in placements
    lastRankedMatchDate: Date; // to calculate decay
}

export interface MatchmakingPlayer {
    userId: string;
    elo: number;
    totalMatches: number;
}

export interface MatchmakingGroup {
    groupId: string;
    type: 'ranked' | 'unranked';

    players: MatchmakingPlayer[];
    averageElo: number;
    highestElo: number;
    lowestElo: number;
    searchStartTime: number; // timestamp in ms
}

export interface Match {
    matchId: string;
    type: 'ranked' | 'unranked';

    teamA: MatchmakingGroup[];
    teamB: MatchmakingGroup[];
    averageEloA: number;
    averageEloB: number;
}
