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

/** Player snapshot used by the Elo calculator after a match. */
export interface MatchmakingPlayer {
    userId: string;
    elo: number;
    totalMatches: number;
}

/** Solo player waiting in the matchmaking queue. */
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
    playerA: QueuedPlayer;
    playerB: QueuedPlayer;
}
