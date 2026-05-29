import { Avatar } from '@/components/ui/Avatar';
import { DEFAULT_PROFILE_AVATAR } from '@/constants/avatars';
import { getRankAsset, getRankFromElo, getRankTranslationKey } from '@/services/rankSystem';
import { type LeaderboardEntry } from '@/services/leaderboardService';
import { useTranslation } from 'react-i18next';

interface LeaderboardRowProps {
    entry: LeaderboardEntry;
    idx: number;
    mode: 'ranked' | 'unranked';
}

function formatPlaytime(seconds: number): string {
    if (!seconds) return '0h';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (h > 0) {
        return m > 0 ? `${h}h ${m}m` : `${h}h`;
    }
    return `${m}m`;
}

export function LeaderboardRow({ entry, idx, mode }: LeaderboardRowProps) {
    const { t } = useTranslation();
    const rankInfo = mode === 'ranked' ? getRankFromElo(entry.elo) : null;
    const isTop1 = idx === 0;
    const isTop2 = idx === 1;
    const isTop3 = idx === 2;
    const translatedRank = rankInfo ? t(getRankTranslationKey(rankInfo.tier), rankInfo.tier) : '';

    let rowStyle = "border-white/5 bg-[#0d1214]/50 hover:bg-[#1a2326]/80";
    let rankColor = "text-[#8b9ba0]";
    let accentColor = "transparent";

    if (isTop1) {
        rowStyle = "border-[#F5D76E]/30 bg-gradient-to-r from-[#F5D76E]/10 to-transparent hover:from-[#F5D76E]/20";
        rankColor = "text-[#F5D76E] drop-shadow-[0_0_10px_rgba(245,215,110,0.6)]";
        accentColor = "#F5D76E";
    } else if (isTop2) {
        rowStyle = "border-[#94a3b8]/30 bg-gradient-to-r from-[#94a3b8]/10 to-transparent hover:from-[#94a3b8]/20";
        rankColor = "text-[#94a3b8] drop-shadow-[0_0_10px_rgba(148,163,184,0.6)]";
        accentColor = "#94a3b8";
    } else if (isTop3) {
        rowStyle = "border-[#b45309]/30 bg-gradient-to-r from-[#b45309]/10 to-transparent hover:from-[#b45309]/20";
        rankColor = "text-[#b45309] drop-shadow-[0_0_10px_rgba(180,83,9,0.6)]";
        accentColor = "#b45309";
    }

    return (
        <div className={`grid grid-cols-12 gap-4 items-center px-6 py-4 border rounded-[2px] transition-all duration-500 relative group ${rowStyle}`}>
            {/* Accent Line */}
            <div
                className="absolute left-0 top-0 bottom-0 w-[2px] transition-all duration-500 group-hover:w-[4px]"
                style={{ backgroundColor: accentColor, boxShadow: accentColor !== 'transparent' ? `0 0 15px ${accentColor}` : 'none' }}
            ></div>

            {/* Rank */}
            <div className={`col-span-1 text-center font-cinzel font-black text-2xl md:text-3xl ${rankColor}`}>
                {idx + 1}
            </div>

            {/* Player */}
            <div className="col-span-3 flex items-center gap-4">
                <div className="relative">
                    {isTop1 && <div className="absolute -inset-1 bg-[#F5D76E] rounded-full opacity-20 animate-pulse"></div>}
                    <Avatar
                        src={entry.avatar || DEFAULT_PROFILE_AVATAR}
                        alt={entry.pseudo}
                        shape="circle"
                        borderVariant={isTop1 ? "gold" : "none"}
                        className="w-10 h-10 md:w-12 md:h-12 relative z-10 transition-transform duration-500 group-hover:scale-110"
                    />
                </div>
                <div className="flex flex-col">
                    <span className="font-bold text-white text-sm md:text-base tracking-widest uppercase">
                        {entry.pseudo}
                    </span>
                    <span className="text-[9px] text-[#8b9ba0] tracking-[0.2em] uppercase opacity-60">
                        {t('leaderboard.level', { level: Math.floor(entry.playtime / 3600) + 1 })}
                    </span>
                </div>
            </div>

            {/* ELO */}
            {mode === 'ranked' && (
                <div className="col-span-2 flex items-center justify-center gap-3">
                    {rankInfo && (
                        <img
                            src={getRankAsset(rankInfo.tier)}
                            alt={translatedRank}
                            className="h-10 w-10 object-contain opacity-90"
                        />
                    )}
                    <div className="flex flex-col items-center">
                        <span className="font-cinzel text-[#F5D76E] text-xl font-black drop-shadow-[0_0_8px_rgba(245,215,110,0.4)]">
                            {entry.elo}
                        </span>
                        {rankInfo && (
                            <span className="text-[8px] font-black tracking-[0.3em] uppercase mt-1 text-center" style={{ color: rankInfo.color }}>
                                {translatedRank} {rankInfo.division > 0 ? rankInfo.division : ''}
                            </span>
                        )}
                    </div>
                </div>
            )}

            {/* Stats */}
            <div className={`${mode === 'ranked' ? 'col-span-1' : 'col-span-2'} text-center font-lato text-sm text-white/80`}>
                {entry.wins + entry.losses}
            </div>
            <div className="col-span-1 text-center font-cinzel font-bold text-[#60a5fa] text-base">
                {entry.wins}
            </div>
            <div className="col-span-1 text-center font-cinzel font-bold text-[#f87171] text-base opacity-80">
                {entry.losses}
            </div>
            <div className="col-span-1 text-center font-lato font-black text-sm">
                {(() => {
                    const total = entry.wins + entry.losses;
                    const ratio = total > 0 ? ((entry.wins / total) * 100).toFixed(1) : '0.0';
                    const ratioVal = parseFloat(ratio);
                    let rColor = "#8b9ba0";
                    if (ratioVal >= 60) rColor = "#4ade80";
                    else if (ratioVal <= 40) rColor = "#f87171";
                    return <span style={{ color: rColor }}>{ratio}%</span>;
                })()}
            </div>

            {/* Playtime */}
            <div className="col-span-2 text-right font-lato text-xs text-[#8b9ba0] pr-4 opacity-70 group-hover:opacity-100 transition-opacity">
                {formatPlaytime(entry.playtime)}
            </div>
        </div>
    );
}
