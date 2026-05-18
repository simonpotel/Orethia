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

export interface MatchmakingPlayer {
    userId: string;
    elo: number;
    totalMatches: number;
}

export interface QueuedPlayer {
    userId: string;
    type: 'ranked' | 'unranked';
    elo: number;
    totalMatches: number;
    searchStartTime: number;
}

export interface Match {
    matchId: string;
    type: 'ranked' | 'unranked';
    players: QueuedPlayer[];
}
