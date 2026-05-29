import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/hooks/useAuth';
import { useAvatarCatalog } from '@/hooks/useAvatarCatalog';
import { Button } from '@/components/ui/Button';
import { AvatarOptionCard } from '@/components/profile/AvatarOptionCard';
import { Avatar } from '@/components/ui/Avatar';
import { ParticlesWrapper } from '@/components/ui/UIParticle';
import { DEFAULT_PROFILE_AVATAR } from '@/constants/avatars';
import { getNextRankThreshold, getRankAsset, getRankFromElo, getRankTierBadges, getRankTranslationKey, RANKS } from '@/services/rankSystem';

function formatPlaytime(seconds: number): string {
    if (!seconds) return '0h';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (h > 0) {
        return m > 0 ? `${h}h ${m}m` : `${h}h`;
    }
    return `${m}m`;
}

function formatJoined(date: string, locale: string): string {
    return new Date(date).toLocaleDateString(locale, {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

function formatShortDate(date: string, locale: string): string {
    const d = new Date(date);
    const dateStr = d.toLocaleDateString(locale, {
        day: '2-digit',
        month: 'short',
    });
    const timeStr = d.toLocaleTimeString(locale, {
        hour: '2-digit',
        minute: '2-digit',
    });
    return `${dateStr} ${timeStr}`;
}

function formatRankLabel(tier: string, division: number): string {
    return division > 0 ? `${tier} ${division}` : tier;
}

function StatCard({
    label,
    value,
    tone = 'text-white',
}: {
    label: string;
    value: string | number;
    tone?: string;
}) {
    return (
        <div className="rounded-sm border border-[#314245] bg-[#0d1214]/90 px-4 py-4">
            <p className="text-[9px] font-bold uppercase tracking-[0.3em] text-[#8b9ba0]">{label}</p>
            <p className={`mt-2 font-cinzel text-2xl font-black ${tone}`}>{value}</p>
        </div>
    );
}

function SummaryPanel({
    title,
    accent,
    playtime,
    wins,
    losses,
    ratio,
}: {
    title: string;
    accent: string;
    playtime: string;
    wins: number;
    losses: number;
    ratio: number;
}) {
    const { t } = useTranslation();
    return (
        <div className="rounded-sm border border-[#314245] bg-[#0d1214]/95 p-5 sm:p-6">
            <div className="flex items-center justify-between border-b border-[#314245]/70 pb-4">
                <h2 className="font-cinzel text-2xl font-black uppercase tracking-[0.18em] text-white">{title}</h2>
                <span className="text-[10px] font-bold uppercase tracking-[0.28em]" style={{ color: accent }}>
                    {t('profile.record')}
                </span>
            </div>

            <div className="mt-5 space-y-4">
                <div className="flex items-center justify-between text-sm">
                    <span className="uppercase tracking-[0.2em] text-[#8b9ba0]">{t('profile.time_played')}</span>
                    <span className="font-cinzel text-xl font-black text-white">{playtime}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                    <span className="uppercase tracking-[0.2em] text-[#8b9ba0]">{t('profile.victories')}</span>
                    <span className="font-cinzel text-xl font-black" style={{ color: accent }}>{wins}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                    <span className="uppercase tracking-[0.2em] text-[#8b9ba0]">{t('profile.defeats')}</span>
                    <span className="font-cinzel text-xl font-black text-[#8b9ba0]">{losses}</span>
                </div>
            </div>

            <div className="mt-6 border-t border-[#314245]/70 pt-5">
                <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-[#8b9ba0]">{t('profile.win_rate')}</p>
                <p className="mt-2 font-cinzel text-5xl font-black text-white">{ratio}%</p>
            </div>
        </div>
    );
}

interface ProfileViewProps {
    onLogout?: () => void;
}

export function ProfileView({ onLogout }: ProfileViewProps) {
    const { t, i18n } = useTranslation();
    const { user, refreshUser, updateAvatar } = useAuth();
    const { avatars, error: catalogError } = useAvatarCatalog();
    const [savingAvatar, setSavingAvatar] = useState<string | null>(null);
    const [avatarError, setAvatarError] = useState<string | null>(null);

    useEffect(() => {
        refreshUser();
    }, []);

    if (!user) return null;

    const elo = user.elo ?? 0;
    const currentRank = getRankFromElo(elo);
    const nextThreshold = getNextRankThreshold(elo);
    const prevThreshold = RANKS.findLast((rank) => rank.threshold <= elo)?.threshold || 0;
    const progress = nextThreshold
        ? Math.min(100, Math.max(0, ((elo - prevThreshold) / (nextThreshold - prevThreshold)) * 100))
        : 100;

    const totalRanked = (user.ranked_wins || 0) + (user.ranked_losses || 0);
    const rankedWinRate = totalRanked > 0 ? Math.round(((user.ranked_wins || 0) / totalRanked) * 100) : 0;
    const totalNormal = (user.unranked_wins || 0) + (user.unranked_losses || 0);
    const normalWinRate = totalNormal > 0 ? Math.round(((user.unranked_wins || 0) / totalNormal) * 100) : 0;
    const totalPlaytimeSeconds = (user.ranked_playtime || 0) + (user.unranked_playtime || 0);
    const totalMatches = totalRanked + totalNormal;
    const overallWins = (user.ranked_wins || 0) + (user.unranked_wins || 0);
    const overallWinRate = totalMatches > 0 ? Math.round((overallWins / totalMatches) * 100) : 0;
    const currentAvatar = user.avatar || DEFAULT_PROFILE_AVATAR;
    const ownedAvatars = user.owned_avatar_paths?.length ? user.owned_avatar_paths : [DEFAULT_PROFILE_AVATAR];
    const selectableAvatars = avatars.filter((avatar) => ownedAvatars.includes(avatar.path));
    const translatedCurrentRank = t(getRankTranslationKey(currentRank.tier), currentRank.tier);

    const handleAvatarSelect = async (avatar: string) => {
        if (avatar === currentAvatar || savingAvatar) return;
        setSavingAvatar(avatar);
        setAvatarError(null);
        try {
            await updateAvatar(avatar);
        } catch (err) {
            setAvatarError((err as Error).message);
        } finally {
            setSavingAvatar(null);
        }
    };

    // paliers visuels des ranks
    const rankBadges = getRankTierBadges();

    return (
        <div className="h-full w-full overflow-y-auto custom-scrollbar animate-in fade-in duration-500">
            <div className="mx-auto flex w-full max-w-[1680px] flex-col gap-5 pb-6">
                <section className="relative overflow-hidden rounded-sm border border-[#314245] bg-[linear-gradient(145deg,rgba(17,22,24,0.98),rgba(10,14,16,0.94))] shadow-2xl">
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(245,215,110,0.08),_transparent_45%)] pointer-events-none" />
                    <div className="relative z-10 grid grid-cols-1 gap-5 p-5 sm:p-6 lg:grid-cols-[auto_1fr] lg:items-center lg:p-8">
                        <div className="flex min-w-0 items-center gap-4 sm:gap-5">
                            <ParticlesWrapper theme="gold" density={16} alwaysOn>
                                <Avatar
                                    src={currentAvatar}
                                    alt={user.pseudo}
                                    shape="circle"
                                    borderVariant="gold"
                                    className="h-24 w-24 shrink-0 shadow-[0_0_30px_rgba(245,215,110,0.18)] sm:h-28 sm:w-28"
                                />
                            </ParticlesWrapper>
                            <div className="min-w-0 flex-1">
                                <p className="text-[10px] font-bold uppercase tracking-[0.42em] text-[#8b9ba0]">{t('profile.title')}</p>
                                <h1 className="mt-2 font-cinzel text-4xl font-black uppercase tracking-[0.12em] text-[#F5D76E] sm:text-5xl whitespace-nowrap">
                                    {user.pseudo}
                                </h1>
                                <div className="mt-4 flex flex-wrap gap-2">
                                    <span className="rounded-sm border border-[#314245] bg-[#0d1214] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.28em] text-[#8b9ba0]">
                                        {t('profile.member_since')} {formatJoined(user.created_at, i18n.resolvedLanguage ?? i18n.language)}
                                    </span>
                                    <span className="rounded-sm border border-[#314245] bg-[#0d1214] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.28em] text-[#8b9ba0]">
                                        {t('profile.global_rank')} #{user.rank || 'n/a'}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                            <StatCard label={t('profile.elo')} value={elo} tone="text-[#F5D76E]" />
                            <StatCard label={t('profile.matches')} value={totalMatches} />
                            <StatCard label={t('profile.win_rate')} value={`${overallWinRate}%`} tone="text-[#4ade80]" />
                            <StatCard label={t('profile.playtime')} value={formatPlaytime(totalPlaytimeSeconds)} />
                        </div>
                    </div>
                </section>

                <section className="rounded-sm border border-[#314245] bg-[#0d1214]/95 p-5 sm:p-6">
                    <div className="flex flex-col gap-2 border-b border-[#314245]/70 pb-4 sm:flex-row sm:items-end sm:justify-between">
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-[0.4em] text-[#F5D76E]">{t('profile.avatar')}</p>
                            <p className="mt-2 text-xs uppercase tracking-[0.2em] text-[#8b9ba0]">
                                {ownedAvatars.length}/{avatars.length} {t('profile.avatar_collection')}
                            </p>
                        </div>
                        {(avatarError || catalogError) && (
                            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#fca5a5]">
                                {avatarError || t('profile.avatar_catalog_unavailable')}
                            </span>
                        )}
                    </div>

                    <div className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-8 2xl:grid-cols-10">
                        {selectableAvatars.map((avatar) => {
                            const isSelected = avatar.path === currentAvatar;
                            const isSaving = savingAvatar === avatar.path;
                            return (
                                <AvatarOptionCard
                                    key={avatar.path}
                                    avatar={avatar}
                                    disabled={!!savingAvatar}
                                    isSaving={isSaving}
                                    isSelected={isSelected}
                                    savingLabel={t('profile.saving')}
                                    selectedLabel={t('profile.selected')}
                                    onSelect={handleAvatarSelect}
                                />
                            );
                        })}
                    </div>
                </section>

                <section className="grid grid-cols-1 gap-5 xl:grid-cols-[300px_minmax(0,1fr)]">
                    <div className="rounded-sm border border-[#314245] bg-[linear-gradient(180deg,rgba(38,51,53,0.75),rgba(13,18,20,0.96))] p-5 sm:p-6">
                        <div className="flex h-full flex-col items-center justify-center text-center">
                            <img
                                src={getRankAsset(currentRank.tier)}
                                alt={translatedCurrentRank}
                                className="h-32 w-32 object-contain drop-shadow-[0_0_25px_rgba(245,215,110,0.2)] sm:h-36 sm:w-36"
                            />
                            <p className="mt-5 text-[10px] font-bold uppercase tracking-[0.36em] text-[#8b9ba0]">{t('profile.current_rank')}</p>
                            <p
                                className="mt-3 w-full break-words text-center font-cinzel text-2xl font-black uppercase tracking-[0.1em] sm:text-3xl px-2"
                                style={{ color: currentRank.color }}
                            >
                                {formatRankLabel(translatedCurrentRank, currentRank.division)}
                            </p>
                        </div>
                    </div>

                    <div className="rounded-sm border border-[#314245] bg-[#0d1214]/95 p-5 sm:p-6">
                        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-[0.38em] text-[#8b9ba0]">{t('profile.ladder_progress')}</p>
                                <p className="mt-2 font-cinzel text-4xl font-black uppercase tracking-[0.14em] text-white sm:text-5xl">
                                    {elo} <span className="text-xl text-[#8b9ba0] sm:text-2xl">elo</span>
                                </p>
                            </div>
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:min-w-[420px]">
                                <StatCard label={t('profile.ranked')} value={totalRanked} />
                                <StatCard label={t('profile.ranked_wr')} value={`${rankedWinRate}%`} tone="text-[#60a5fa]" />
                                <StatCard label={t('profile.normal')} value={totalNormal} />
                                <StatCard label={t('profile.normal_wr')} value={`${normalWinRate}%`} tone="text-[#d1d5db]" />
                            </div>
                        </div>

                        <div className="mt-6 rounded-sm border border-[#314245] bg-[#10171a] p-4 sm:p-5">
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                                <div>
                                    <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#8b9ba0]">
                                        {nextThreshold ? t('profile.next_threshold', { elo: nextThreshold }) : t('profile.max_tier')}
                                    </p>
                                    <p className="mt-2 text-sm font-bold uppercase tracking-[0.22em]" style={{ color: currentRank.color }}>
                                        {Math.round(progress)}% {t('profile.secured')}
                                    </p>
                                </div>
                                <div className="flex items-center gap-4 text-[10px] font-bold uppercase tracking-[0.26em] text-[#8b9ba0]">
                                    <span>{prevThreshold}</span>
                                    <span>{nextThreshold ?? t('profile.max')}</span>
                                </div>
                            </div>

                            <div className="mt-4 h-4 overflow-hidden rounded-full border border-[#314245] bg-[#080c0e] p-[2px]">
                                <div
                                    className="h-full rounded-full transition-all duration-700"
                                    style={{
                                        width: `${progress}%`,
                                        background: `linear-gradient(90deg, ${currentRank.color}99, ${currentRank.color})`,
                                        boxShadow: `0 0 24px ${currentRank.color}44`,
                                    }}
                                />
                            </div>
                        </div>
                    </div>
                </section>

                <section className="grid grid-cols-1 gap-5 2xl:grid-cols-[minmax(0,1fr)_320px_320px]">
                    <div className="rounded-sm border border-[#314245] bg-[#0d1214]/92 pt-5 px-5 pb-2 sm:pt-6 sm:px-6 sm:pb-3">
                        <div className="flex flex-col gap-4 border-b border-[#314245]/70 pb-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                            <div>
                                <p className="text-[10px] font-bold uppercase tracking-[0.4em] text-[#F5D76E]">{t('profile.ranks')}</p>
                                <p className="mt-2 text-xs uppercase tracking-[0.2em] text-[#8b9ba0]">{t('profile.tiers_overview')}</p>
                            </div>
                            <div className="inline-flex items-center gap-2 rounded-sm border border-[#314245] bg-[#111618] px-3 py-2 self-start sm:self-auto">
                                <img src="/ui/Gold.webp" alt="" className="h-5 w-5 object-contain" />
                                <span className="text-[10px] font-bold uppercase tracking-[0.28em] text-[#8b9ba0]">{t('profile.season')}</span>
                            </div>
                        </div>

                        <div className="mt-5 flex gap-3 overflow-x-auto pb-2 custom-scrollbar">
                            {rankBadges.map((badge) => {
                                const isActive = badge.tier === currentRank.tier;
                                const translatedBadgeRank = t(getRankTranslationKey(badge.tier), badge.tier);
                                return (
                                    <div
                                        key={badge.tier}
                                        className={`min-w-[136px] rounded-sm border px-3 py-4 transition-colors ${isActive ? 'border-[#F5D76E]/60 bg-[#1a2326]' : 'border-[#314245] bg-[#10171a]'}`}
                                    >
                                        <img
                                            src={badge.asset}
                                            alt={translatedBadgeRank}
                                            className="mx-auto h-16 w-16 object-contain"
                                        />
                                        <p
                                            className="mt-3 text-center font-cinzel text-xs sm:text-sm font-black uppercase leading-tight tracking-[0.04em] break-words"
                                            style={{ color: badge.color }}
                                        >
                                            {translatedBadgeRank}
                                        </p>
                                        <p className="mt-2 text-center text-[10px] font-bold uppercase tracking-[0.16em] text-[#8b9ba0] break-words">
                                            {badge.threshold}+ elo
                                        </p>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <SummaryPanel
                        title={t('profile.ranked')}
                        accent="#60a5fa"
                        playtime={formatPlaytime(user.ranked_playtime || 0)}
                        wins={user.ranked_wins || 0}
                        losses={user.ranked_losses || 0}
                        ratio={rankedWinRate}
                    />

                    <SummaryPanel
                        title={t('profile.normal')}
                        accent="#F5D76E"
                        playtime={formatPlaytime(user.unranked_playtime || 0)}
                        wins={user.unranked_wins || 0}
                        losses={user.unranked_losses || 0}
                        ratio={normalWinRate}
                    />
                </section>

                <section className="rounded-sm border border-[#314245] bg-[linear-gradient(180deg,rgba(17,22,24,0.98),rgba(10,14,16,0.96))] shadow-2xl">
                    <div className="flex flex-col gap-3 border-b border-[#314245]/70 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                        <div>
                            <p className="text-[10px] font-bold uppercase tracking-[0.4em] text-[#F5D76E]">{t('profile.recent_matches')}</p>
                            <p className="mt-2 text-xs uppercase tracking-[0.2em] text-[#8b9ba0]">{t('profile.latest_results')}</p>
                        </div>
                        <span className="rounded-sm border border-[#314245] bg-[#263335] px-3 py-2 text-[10px] font-bold uppercase tracking-[0.3em] text-[#8b9ba0] self-start sm:self-auto">
                            {t('profile.last_10')}
                        </span>
                    </div>

                    <div className="grid grid-cols-1 gap-3 p-4 sm:p-5 xl:grid-cols-2">
                        {!user.recent_matches || user.recent_matches.length === 0 ? (
                            <div className="col-span-full flex min-h-[220px] items-center justify-center text-[#8b9ba0] opacity-50">
                                <p className="font-cinzel text-lg font-black uppercase tracking-[0.24em]">{t('profile.no_records')}</p>
                            </div>
                        ) : (
                            user.recent_matches.map((match) => {
                                const isWin = match.result === 'win';
                                const eloDiff = (match.elo_after !== null && match.elo_before !== null) ? (match.elo_after - match.elo_before) : 0;
                                const eloSign = eloDiff > 0 ? '+' : '';
                                const matchRank = getRankFromElo(match.elo_after ?? match.elo_before ?? user.elo ?? 0);

                                return (
                                    <div
                                        key={match.id}
                                        className={`relative overflow-hidden rounded-sm border px-4 py-4 transition-all duration-300 ${match.type === 'ranked'
                                            ? 'border-blue-500/20 bg-[#0c1013] hover:border-blue-500/40 hover:bg-[#0e161c] hover:shadow-[0_0_15px_rgba(59,130,246,0.05)]'
                                            : 'border-[#ffffff]/6 bg-[#0d1214] hover:border-[#314245] hover:bg-[#12191c]'
                                            }`}
                                    >
                                        <div
                                            className="absolute inset-y-0 left-0 w-[3px]"
                                            style={{
                                                background: isWin
                                                    ? 'linear-gradient(180deg, #60a5fa 0%, #93c5fd 100%)'
                                                    : 'linear-gradient(180deg, #ef4444 0%, #fca5a5 100%)',
                                            }}
                                        />

                                        <div className="flex items-center justify-between gap-4 pl-2">
                                            <div className="flex items-center gap-4 min-w-0">
                                                {match.type === 'ranked' ? (
                                                    <img 
                                                        src={getRankAsset(matchRank.tier)} 
                                                        alt={matchRank.tier} 
                                                        className="w-11 h-11 object-contain drop-shadow-[0_0_8px_rgba(96,165,250,0.2)] shrink-0"
                                                    />
                                                ) : (
                                                    <img 
                                                        src="/ui/Sword.webp" 
                                                        alt="Normal Match" 
                                                        className="w-10 h-10 object-contain opacity-40 brightness-75 shrink-0 mx-0.5" 
                                                    />
                                                )}

                                                <div className="min-w-0">
                                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                                        <span
                                                            className="font-cinzel text-2xl font-black uppercase tracking-[0.15em]"
                                                            style={{ color: isWin ? '#93c5fd' : '#fca5a5' }}
                                                        >
                                                            {isWin ? t('profile.victory') : t('profile.defeat')}
                                                        </span>
                                                        <span className={`font-cinzel text-xs font-bold tracking-[0.2em] ${match.type === 'ranked' ? 'text-[#60a5fa]' : 'text-[#8b9ba0]'
                                                            }`}>
                                                            {match.type === 'ranked' ? t('profile.ranked').toUpperCase() : t('profile.normal').toUpperCase()}
                                                        </span>
                                                    </div>

                                                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[10px] font-bold uppercase tracking-[0.24em] text-[#8b9ba0]">
                                                        <span>{formatPlaytime(match.duration_seconds)}</span>
                                                        <span className="text-white/15">•</span>
                                                        <span>{formatShortDate(match.created_at, i18n.resolvedLanguage ?? i18n.language)}</span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="text-right">
                                                {match.type === 'ranked' ? (
                                                    <>
                                                        <p className="font-cinzel text-3xl font-black text-[#F5D76E]">
                                                            {eloSign}{eloDiff}
                                                        </p>
                                                        <p className="text-[9px] font-bold uppercase tracking-[0.26em] text-[#8b9ba0]">elo</p>
                                                    </>
                                                ) : (
                                                    <p className="font-cinzel text-2xl font-black text-[#8b9ba0]">-</p>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </section>

                {onLogout && (
                    <section className="flex justify-end border-t border-[#314245]/60 pt-5">
                        <Button
                            variant="simple"
                            onClick={onLogout}
                            className="bg-transparent border-[#d94848]/40 text-[#d94848] hover:border-[#ff6b6b]/60 hover:bg-[#2a0d0d]/60 hover:text-[#ff8a8a]"
                        >
                            {t('lobby.logout')}
                        </Button>
                    </section>
                )}
            </div>
        </div>
    );
}
