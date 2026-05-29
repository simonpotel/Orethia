export type RankTier = 'Bronze' | 'Silver' | 'Gold' | 'Platinum' | 'Diamond' | 'Champion' | 'Grand Champion' | 'Orethian Legend';

export interface RankInfo {
    tier: RankTier;
    division: number; // 1 to 3
    color: string;
    threshold: number;
}

export interface RankTierBadge {
    tier: RankTier;
    threshold: number;
    color: string;
    asset: string;
}

export const RANKS: RankInfo[] = [
    { tier: 'Bronze', division: 1, color: '#cd7f32', threshold: 0 },
    { tier: 'Bronze', division: 2, color: '#cd7f32', threshold: 400 },
    { tier: 'Bronze', division: 3, color: '#cd7f32', threshold: 600 },
    { tier: 'Silver', division: 1, color: '#c0c0c0', threshold: 800 },
    { tier: 'Silver', division: 2, color: '#c0c0c0', threshold: 950 },
    { tier: 'Silver', division: 3, color: '#c0c0c0', threshold: 1100 },
    { tier: 'Gold', division: 1, color: '#ffd700', threshold: 1200 },
    { tier: 'Gold', division: 2, color: '#ffd700', threshold: 1350 },
    { tier: 'Gold', division: 3, color: '#ffd700', threshold: 1500 },
    { tier: 'Platinum', division: 1, color: '#e5e4e2', threshold: 1650 },
    { tier: 'Platinum', division: 2, color: '#e5e4e2', threshold: 1800 },
    { tier: 'Platinum', division: 3, color: '#e5e4e2', threshold: 1950 },
    { tier: 'Diamond', division: 1, color: '#b9f2ff', threshold: 2100 },
    { tier: 'Diamond', division: 2, color: '#b9f2ff', threshold: 2250 },
    { tier: 'Diamond', division: 3, color: '#b9f2ff', threshold: 2400 },
    { tier: 'Champion', division: 1, color: '#ff7f7f', threshold: 2600 },
    { tier: 'Champion', division: 2, color: '#ff7f7f', threshold: 2800 },
    { tier: 'Champion', division: 3, color: '#ff7f7f', threshold: 3000 },
    { tier: 'Grand Champion', division: 1, color: '#ff00ff', threshold: 3300 },
    { tier: 'Grand Champion', division: 2, color: '#ff00ff', threshold: 3600 },
    { tier: 'Grand Champion', division: 3, color: '#ff00ff', threshold: 4000 },
    { tier: 'Orethian Legend', division: 0, color: '#f5d76e', threshold: 4500 },
];

export function getRankFromElo(elo: number): RankInfo {
    let currentRank = RANKS[0];
    for (const rank of RANKS) {
        if (elo >= rank.threshold) {
            currentRank = rank;
        } else {
            break;
        }
    }
    return currentRank;
}

export function getNextRankThreshold(elo: number): number | null {
    for (const rank of RANKS) {
        if (rank.threshold > elo) {
            return rank.threshold;
        }
    }
    return null;
}

const RANK_ASSETS: Record<RankTier, string> = {
    Bronze: '/ui/BronzeRank.webp',
    Silver: '/ui/SilverRank.webp',
    Gold: '/ui/GoldRank.webp',
    Platinum: '/ui/PlatiniumRank.webp',
    Diamond: '/ui/DiamondRank.webp',
    Champion: '/ui/ChampionRank.webp',
    'Grand Champion': '/ui/GrandChampionRank.webp',
    'Orethian Legend': '/ui/OrethianLegendRank.webp',
};

export function getRankAsset(tier: RankTier): string {
    return RANK_ASSETS[tier];
}

export function getRankTranslationKey(tier: RankTier): string {
    return `ranks.${tier.toLowerCase().replace(/\s+/g, '_')}`;
}

export function getRankTierBadges(): RankTierBadge[] {
    const seen = new Set<RankTier>();
    return RANKS.filter((rank) => {
        if (seen.has(rank.tier)) return false;
        seen.add(rank.tier);
        return true;
    }).map((rank) => ({
        tier: rank.tier,
        threshold: rank.threshold,
        color: rank.color,
        asset: getRankAsset(rank.tier),
    }));
}
