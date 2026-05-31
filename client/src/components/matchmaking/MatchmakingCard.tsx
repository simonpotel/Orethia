import { useMatchmaking } from '@/hooks/useMatchmaking';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/Button';
import { getRankFromElo, getRankAsset } from '@/services/rankSystem';
import { useTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';

interface MatchmakingCardProps {
    mode: 'ranked' | 'unranked' | null;
    onCancel: () => void;
}

function formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
}

export function MatchmakingCard({ mode, onCancel }: MatchmakingCardProps) {
    const { t } = useTranslation();
    const { status, elapsedSeconds, queueStatus, matchFound, phase, lastError } = useMatchmaking(mode);
    const { user } = useAuth();
    const [forceStartDeadline, setForceStartDeadline] = useState<number | null>(null);
    const [displayForceStartMs, setDisplayForceStartMs] = useState<number | null>(null);

    useEffect(() => {
        if (!queueStatus || queueStatus.forceStartInMs === null) {
            setForceStartDeadline(null);
            setDisplayForceStartMs(null);
            return;
        }

        const nextMs = Math.max(0, queueStatus.forceStartInMs);
        setForceStartDeadline(Date.now() + nextMs);
        setDisplayForceStartMs(nextMs);
    }, [queueStatus?.forceStartInMs, queueStatus?.queueSize]);

    useEffect(() => {
        if (forceStartDeadline === null) return;

        const tick = () => {
            setDisplayForceStartMs(Math.max(0, forceStartDeadline - Date.now()));
        };

        tick();
        const timer = window.setInterval(tick, 250);
        return () => window.clearInterval(timer);
    }, [forceStartDeadline]);

    if (!mode) return null;

    const phaseLabels: Record<string, string> = {
        connecting: 'Connecting to matchmaking server...',
        queued: 'In queue, waiting for opponents...',
        matched: 'Match found! Waiting for host to create lobby...',
        creating_lobby: 'Generating the map and creating the lobby...',
        joining_lobby: 'Joining the lobby...',
        waiting_players: 'Waiting for other players to join...',
        in_lobby: 'In lobby, preparing to start...',
        failed: 'Matchmaking failed',
    };
    const phaseLabel = phaseLabels[phase] ?? status;

    const isRanked = mode === 'ranked';
    const activeColor = isRanked ? '#60a5fa' : '#F5D76E';
    const activeGlow = isRanked ? 'rgba(96,165,250,0.25)' : 'rgba(245,215,110,0.2)';
    const userRank = getRankFromElo(user?.elo ?? 0);

    return (
        <div
            className="fixed bottom-6 right-6 z-[200] w-[340px] overflow-hidden rounded-sm border backdrop-blur-xl bg-[#080c0e]/95 shadow-[0_15px_50px_rgba(0,0,0,0.9)] p-5 flex flex-col gap-4 font-cinzel transition-all duration-300 transform translate-y-0"
            style={{
                borderColor: `${activeColor}40`,
                boxShadow: `0 10px 40px -10px ${activeGlow}`
            }}
        >
            {/* Background glowing gradient overlay */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
                <div
                    className="absolute -top-12 -left-12 w-32 h-32 rounded-full opacity-10 filter blur-2xl animate-pulse"
                    style={{ background: activeColor, animationDuration: '4s' }}
                />
                <div className="absolute bottom-0 right-0 left-0 h-[2px] bg-gradient-to-r from-transparent via-[#F5D76E]/30 to-transparent" />
            </div>

            {/* Main content row */}
            <div className="relative z-10 flex items-center gap-4">
                {/* Sonar Radar Matchmaking Scanner */}
                <div className="relative flex items-center justify-center w-14 h-14 shrink-0 bg-[#0e1619] border border-[#314245] rounded-sm p-1">
                    <div
                        className="absolute inset-2 rounded-full border opacity-20 animate-ping"
                        style={{ borderColor: activeColor }}
                    />
                    <div
                        className="absolute inset-1.5 rounded-full border-2 border-t-transparent animate-spin"
                        style={{ borderColor: activeColor, borderTopColor: 'transparent', animationDuration: '1.5s' }}
                    />
                    <img
                        src={isRanked ? getRankAsset(userRank.tier) : "/ui/Sword.webp"}
                        className={`${isRanked ? 'w-8 h-8' : 'w-6 h-6'} object-contain drop-shadow-[0_0_5px_rgba(245,215,110,0.4)] animate-pulse`}
                        alt=""
                        style={{ animationDuration: '2s' }}
                    />
                </div>

                {/* Queue status & info */}
                <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                    <div className="flex items-center justify-between">
                        <span
                            className="text-xs font-black tracking-[0.18em] uppercase"
                            style={{ color: activeColor }}
                        >
                            {isRanked ? t('matchmaking.competitive_queue', 'COMPETITIVE QUEUE') : t('matchmaking.casual_queue', 'CASUAL QUEUE')}
                        </span>
                        <span className="text-[#f4eef5] text-lg font-bold font-lato tabular-nums tracking-normal drop-shadow-[0_0_6px_rgba(255,255,255,0.2)]">
                            {formatTime(elapsedSeconds)}
                        </span>
                    </div>

                    <div className="text-[#a8b5b8] text-[10px] font-bold uppercase tracking-[0.15em] truncate">
                        {matchFound ? phaseLabel : status}
                    </div>
                    {lastError && (
                        <div className="text-[#d94848] text-[10px] font-bold uppercase tracking-[0.15em] truncate">
                            {lastError.reason}{lastError.requeued ? ' (requeued)' : ''}
                        </div>
                    )}

                    {queueStatus && !matchFound && (
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-[#8b9ba0]">
                            {isRanked && (
                                <>
                                    <div>
                                        {t('matchmaking.rank', 'RANK')}: <span style={{ color: userRank.color }} className="font-bold">{userRank.tier} {userRank.division > 0 ? userRank.division : ''}</span>
                                    </div>
                                    <span className="text-white/10">•</span>
                                </>
                            )}
                            <div>
                                {t('matchmaking.players', 'PLAYERS')}: <span className="text-[#f4eef5]" style={{ color: activeColor }}>{queueStatus.queueSize}</span>
                            </div>
                            <span className="text-white/10">•</span>
                            {queueStatus.queueSize < 2 ? (
                                <div className="lowercase italic tracking-normal text-[#8b9ba0]/60">{t('matchmaking.waiting', 'waiting...')}</div>
                            ) : displayForceStartMs !== null && displayForceStartMs > 0 ? (
                                <div>
                                    {t('matchmaking.starts_in', 'STARTS IN')} <span className="text-white font-bold" style={{ color: activeColor }}>{Math.ceil(displayForceStartMs / 1000)}S</span>
                                </div>
                            ) : (
                                <div className="animate-pulse" style={{ color: activeColor }}>{t('matchmaking.starting', 'STARTING...')}</div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Cancel Button */}
            {!matchFound && (
                <Button
                    variant="simple"
                    onClick={onCancel}
                    className="relative z-10 w-full bg-transparent border border-[#d94848]/40 hover:border-[#ff5e5e]/80 text-[#d94848] hover:text-[#ff5e5e] font-bold text-xs uppercase tracking-[0.2em] py-2 px-3 transition-all duration-300 rounded-sm cursor-pointer hover:bg-[#d94848]/5 active:scale-[0.98] overflow-hidden group"
                >
                    <div className="absolute inset-0 bg-gradient-to-r from-[#d94848]/0 via-[#d94848]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                    {t('matchmaking.cancel_queue', 'CANCEL QUEUE')}
                </Button>
            )}
        </div>
    );
}
