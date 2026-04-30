import { useAuth } from '@/hooks/useAuth';
import { Avatar } from '@/components/ui/Avatar';
import { ParticlesWrapper } from '@/components/ui/UIParticle';
import { getRankFromElo, getNextRankThreshold, RANKS } from '@/services/rankSystem';

function formatPlaytime(seconds: number): string {
    if (!seconds) return '0h';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (h > 0) {
        return m > 0 ? `${h}h ${m}m` : `${h}h`;
    }
    return `${m}m`;
}

export function ProfileView() {
    const { user } = useAuth();

    if (!user) return null;

    const elo = user.elo ?? 0;
    const currentRank = getRankFromElo(elo);
    const nextThreshold = getNextRankThreshold(elo);
    const prevThreshold = RANKS.findLast((r) => r.threshold <= elo)?.threshold || 0;

    const progress = nextThreshold
        ? Math.min(100, Math.max(0, ((elo - prevThreshold) / (nextThreshold - prevThreshold)) * 100))
        : 100;

    const totalRanked = (user.ranked_wins || 0) + (user.ranked_losses || 0);
    const rankedWinRate = totalRanked > 0 ? Math.round(((user.ranked_wins || 0) / totalRanked) * 100) : 0;
    const totalNormal = (user.unranked_wins || 0) + (user.unranked_losses || 0);
    const normalWinRate = totalNormal > 0 ? Math.round(((user.unranked_wins || 0) / totalNormal) * 100) : 0;

    const totalPlaytimeSeconds = (user.ranked_playtime || 0) + (user.unranked_playtime || 0);

    return (
        <div className="w-full h-full flex flex-col lg:flex-row p-4 sm:p-6 lg:p-12 overflow-hidden animate-in fade-in duration-500 gap-6 lg:gap-8">
            {/* Left Column: Stats & Progress */}
            <div className="w-full lg:w-1/2 flex flex-col overflow-y-auto pr-0 lg:pr-4 custom-scrollbar relative">
                <div className="w-full min-h-full flex flex-col bg-[#111618] border border-[#314245] rounded-sm p-8 shadow-2xl relative">
                    <div className="absolute inset-0 pointer-events-none opacity-20 mix-blend-overlay"></div>

                    {/* Section Profil */}
                    <div className="flex flex-col md:flex-row items-center gap-8 border-b border-[#314245] pb-8 mb-8 relative z-10">
                        <ParticlesWrapper theme="gold" density={20} alwaysOn>
                            <Avatar
                                src={user.avatar || "/avatars/healer.webp"}
                                alt={user.pseudo}
                                shape="circle"
                                borderVariant="gold"
                                className="w-32 h-32 shadow-[0_0_30px_rgba(245,215,110,0.2)]"
                            />
                        </ParticlesWrapper>
                        <div className="flex-1 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
                            <div className="text-center md:text-left">
                                <h1 className="text-4xl font-cinzel font-bold text-[#F5D76E] tracking-[0.1em] drop-shadow-[0_0_10px_rgba(245,215,110,0.3)] uppercase">{user.pseudo}</h1>
                                <p className="text-[#8b9ba0] mt-2 tracking-widest uppercase text-sm">Joined {new Date(user.created_at).toLocaleDateString()}</p>
                            </div>
                            <div className="flex flex-col items-center md:items-end">
                                <span className="text-[#8b9ba0] text-[10px] font-bold uppercase tracking-[0.3em] mb-1">Total Playtime</span>
                                <span className="text-white font-cinzel text-2xl font-bold tracking-wider">{formatPlaytime(totalPlaytimeSeconds)}</span>
                            </div>
                        </div>
                    </div>

                    {/* Section Rang & Progression */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8 relative z-10">
                        <div className="lg:col-span-2 bg-[#0d1214] border border-[#314245] rounded-sm p-8 flex flex-col items-center justify-center relative overflow-hidden group shadow-inner">
                            <div className="absolute inset-0 bg-gradient-to-br from-[#1a2326] to-transparent opacity-50"></div>
                            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(245,215,110,0.03)_0%,_transparent_70%)] opacity-100"></div>

                            <div className="relative z-10 flex flex-col items-center w-full">
                                <div className="text-[10px] text-[#8b9ba0] font-bold tracking-[0.5em] uppercase mb-4 opacity-70">Current Rank</div>

                                <div className="flex flex-col items-center mb-6">
                                    <div
                                        className="w-full text-center font-cinzel font-black italic tracking-tighter mb-1 select-none break-words leading-tight"
                                        style={{
                                            fontSize: 'clamp(1.5rem, 3.5vw, 3.25rem)',
                                            color: currentRank.color,
                                            textShadow: `0 0 30px ${currentRank.color}44, 0 0 60px ${currentRank.color}11`
                                        }}
                                    >
                                        {currentRank.tier.toUpperCase()} {currentRank.division > 0 ? currentRank.division : ''}
                                    </div>
                                    <div className="h-[2px] w-32 bg-gradient-to-r from-transparent via-[#F5D76E] to-transparent opacity-30 mt-2"></div>
                                </div>

                                <div className="w-full max-w-md">
                                    <div className="flex justify-between text-[10px] text-[#8b9ba0] font-bold uppercase tracking-[0.3em] mb-2 px-1">
                                        <span className="text-[#F5D76E]">{elo} ELO</span>
                                        {nextThreshold ? <span className="opacity-50">NEXT: {nextThreshold}</span> : <span className="text-[#F5D76E] animate-pulse">MAX RANK REACHED</span>}
                                    </div>
                                    <div className="h-3 w-full bg-[#080c0e] border border-[#314245] rounded-full overflow-hidden p-[2px] shadow-lg">
                                        <div
                                            className="h-full rounded-full transition-all duration-1000 ease-out"
                                            style={{
                                                width: `${progress}%`,
                                                backgroundColor: currentRank.color,
                                                boxShadow: `0 0 20px ${currentRank.color}44`
                                            }}
                                        >
                                            <div className="w-full h-full bg-gradient-to-t from-black/20 to-white/20"></div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="bg-[#263335] border border-[#314245] rounded-sm p-6 flex flex-col items-center justify-center shadow-2xl relative overflow-hidden">
                            <p className="text-[#8b9ba0] tracking-widest text-[10px] uppercase mb-2 relative z-10">Global Scoreboard</p>
                            <p className="text-5xl font-bold font-cinzel text-white drop-shadow-[0_0_15px_rgba(255,255,255,0.3)] relative z-10">#{user.rank || 'N/A'}</p>
                        </div>
                    </div>

                    {/* Grille de Statistiques */}
                    <div className="flex-1 relative z-10">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 h-full">
                        <div className="bg-[#0d1214] border border-[#314245]/50 rounded-sm p-8 hover:border-[#60a5fa]/40 transition-all group overflow-hidden relative">
                            <div className="absolute inset-0 bg-gradient-to-br from-[#60a5fa]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                            <div className="flex items-center justify-between border-b border-[#314245] pb-4 mb-6">
                                <h2 className="text-[#f4eef5] font-cinzel text-xl tracking-[0.2em] uppercase">RANKED</h2>
                            </div>
                            <div className="space-y-4">
                                <div className="flex justify-between items-center group/item transition-all">
                                    <span className="text-[#8b9ba0] text-xs uppercase tracking-[0.2em] group-hover:text-[#F5D76E] transition-colors">Time Played</span>
                                    <span className="text-white font-bold font-lato text-sm">{formatPlaytime(user.ranked_playtime || 0)}</span>
                                </div>
                                <div className="flex justify-between items-center group/item transition-all">
                                    <span className="text-[#8b9ba0] text-xs uppercase tracking-[0.2em] group-hover:text-white transition-colors">Matches</span>
                                    <span className="text-white font-bold font-cinzel text-lg">{totalRanked}</span>
                                </div>
                                <div className="flex justify-between items-center group/item">
                                    <span className="text-[#8b9ba0] text-xs uppercase tracking-[0.2em] group-hover:text-[#60a5fa] transition-colors">Victories</span>
                                    <span className="text-[#60a5fa] font-bold font-cinzel text-lg">{user.ranked_wins || 0}</span>
                                </div>
                                <div className="flex justify-between items-center group/item">
                                    <span className="text-[#8b9ba0] text-xs uppercase tracking-[0.2em] group-hover:text-[#d94848] transition-colors">Defeats</span>
                                    <span className="text-[#d94848] font-bold font-cinzel text-lg">{user.ranked_losses || 0}</span>
                                </div>
                                <div className="pt-6 border-t border-[#314245]/50 mt-4">
                                    <div className="flex justify-between items-end">
                                        <span className="text-[#8b9ba0] text-[10px] uppercase tracking-[0.3em] mb-1">Win Ratio</span>
                                        <span className="text-[#F5D76E] text-4xl font-black font-cinzel leading-none drop-shadow-[0_0_10px_rgba(245,215,110,0.2)]">{rankedWinRate}%</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="bg-[#0d1214] border border-[#314245]/50 rounded-sm p-8 hover:border-[#8b9ba0]/40 transition-all group overflow-hidden relative">
                            <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                            <div className="flex items-center justify-between border-b border-[#314245] pb-4 mb-6">
                                <h2 className="text-[#f4eef5] font-cinzel text-xl tracking-[0.2em] uppercase">NORMAL</h2>
                            </div>
                            <div className="space-y-4">
                                <div className="flex justify-between items-center">
                                    <span className="text-[#8b9ba0] text-xs uppercase tracking-[0.2em] transition-colors group-hover:text-[#8b9ba0]">Time Played</span>
                                    <span className="text-white font-bold font-lato text-sm">{formatPlaytime(user.unranked_playtime || 0)}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-[#8b9ba0] text-xs uppercase tracking-[0.2em]">Matches</span>
                                    <span className="text-[#f4eef5] font-bold font-cinzel text-lg">{totalNormal}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-[#8b9ba0] text-xs uppercase tracking-[0.2em]">Victories</span>
                                    <span className="text-[#f4eef5] font-bold font-cinzel text-lg">{user.unranked_wins || 0}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="text-[#8b9ba0] text-xs uppercase tracking-[0.2em]">Defeats</span>
                                    <span className="text-[#8b9ba0] font-bold font-cinzel text-lg">{user.unranked_losses || 0}</span>
                                </div>
                                <div className="pt-6 border-t border-[#314245]/50 mt-4">
                                    <div className="flex justify-between items-end">
                                        <span className="text-[#8b9ba0] text-[10px] uppercase tracking-[0.3em] mb-1">Win Ratio</span>
                                        <span className="text-[#8b9ba0] text-4xl font-black font-cinzel leading-none">{normalWinRate}%</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        {/* Right Column: Match History */}
        <div className="w-full lg:w-1/2 bg-[#111618] border border-[#314245] rounded-sm p-6 lg:p-8 shadow-2xl flex flex-col relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-b from-[#1a2326]/50 to-transparent pointer-events-none"></div>
                <div className="flex items-center justify-between border-b border-[#314245] pb-4 mb-6 relative z-10">
                    <h2 className="text-[#f4eef5] font-cinzel text-xl tracking-[0.2em] uppercase">Match History</h2>
                    <span className="text-[#8b9ba0] text-[10px] uppercase tracking-widest bg-[#263335] px-3 py-1 rounded-sm border border-[#314245]">Last 10 Games</span>
                </div>

                <div className="flex-1 min-h-0 flex flex-col gap-1.5 overflow-y-auto custom-scrollbar relative z-10">
                    {!user.recent_matches || user.recent_matches.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-[#8b9ba0] opacity-50">
                            <svg className="w-16 h-16 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <p className="font-cinzel tracking-[0.2em] uppercase">No battle records found</p>
                        </div>
                    ) : (
                        user.recent_matches.map((match) => {
                            const isWin = match.result === 'win';
                            const eloDiff = (match.elo_after !== null && match.elo_before !== null) ? (match.elo_after - match.elo_before) : 0;
                            const eloSign = eloDiff > 0 ? "+" : "";

                            return (
                                <div key={match.id} className="flex-shrink-0 h-14 relative flex items-center group overflow-hidden rounded-[2px] border border-[#ffffff]/5 transition-all duration-500 hover:scale-[1.01] hover:border-[#ffffff]/10 shadow-[0_4px_15px_rgba(0,0,0,0.5)] cursor-default">
                                    
                                    {/* Base Background Gradient based on Win/Loss */}
                                    <div 
                                        className="absolute inset-0 z-0 transition-opacity duration-500"
                                        style={{
                                            background: isWin 
                                                ? 'linear-gradient(135deg, rgba(8, 20, 30, 0.9) 0%, rgba(13, 30, 45, 0.5) 100%)' 
                                                : 'linear-gradient(135deg, rgba(30, 10, 10, 0.9) 0%, rgba(20, 5, 8, 0.5) 100%)'
                                        }}
                                    />

                                    {/* Ethereal Hover Glow */}
                                    <div 
                                        className="absolute inset-0 z-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none mix-blend-screen"
                                        style={{
                                            background: isWin
                                                ? 'radial-gradient(circle at 10% 50%, rgba(96, 165, 250, 0.2) 0%, transparent 60%)'
                                                : 'radial-gradient(circle at 10% 50%, rgba(217, 72, 72, 0.2) 0%, transparent 60%)'
                                        }}
                                    />

                                    {/* Accent Side Line */}
                                    <div 
                                        className="absolute left-0 top-0 bottom-0 w-[2px] z-10 transition-all duration-500 group-hover:w-[3px]"
                                        style={{ 
                                            background: isWin 
                                                ? 'linear-gradient(180deg, #3b82f6 0%, #60a5fa 50%, #3b82f6 100%)'
                                                : 'linear-gradient(180deg, #ef4444 0%, #f87171 50%, #ef4444 100%)',
                                            boxShadow: isWin ? '0 0 15px rgba(96, 165, 250, 0.8)' : '0 0 15px rgba(248, 113, 113, 0.8)'
                                        }}
                                    />

                                    <div className="flex flex-1 items-center h-full pl-6 z-10 relative">
                                        
                                        {/* Glassmorphism Icon Ring */}
                                        <div className="hidden sm:flex items-center justify-center w-7 h-7 mr-4 rounded-full border border-white/10 bg-white/5 shadow-inner backdrop-blur-sm group-hover:border-white/20 transition-all duration-500">
                                            {isWin ? (
                                                <svg className="w-3.5 h-3.5 text-[#93c5fd] drop-shadow-[0_0_5px_rgba(147,197,253,0.8)]" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"/></svg>
                                            ) : (
                                                <svg className="w-3.5 h-3.5 text-[#fca5a5] drop-shadow-[0_0_5px_rgba(252,165,165,0.8)]" fill="currentColor" viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12 19 6.41Z"/></svg>
                                            )}
                                        </div>

                                        <div className="flex flex-col justify-center gap-[1px]">
                                            <div className="flex items-end gap-3">
                                                {/* Text Gradient for Victory/Defeat */}
                                                <span 
                                                    className="font-cinzel font-black text-[14px] tracking-[0.25em] uppercase bg-clip-text text-transparent group-hover:drop-shadow-[0_0_8px_rgba(255,255,255,0.3)] transition-all"
                                                    style={{ 
                                                        backgroundImage: isWin 
                                                            ? 'linear-gradient(to right, #93c5fd, #e0f2fe)'
                                                            : 'linear-gradient(to right, #fca5a5, #fee2e2)'
                                                    }}
                                                >
                                                    {isWin ? 'Victory' : 'Defeat'}
                                                </span>
                                                <span className="text-[9px] text-[#8b9ba0] font-cinzel mb-[2px] opacity-70 group-hover:opacity-100 transition-opacity">
                                                    {formatPlaytime(match.duration_seconds)}
                                                </span>
                                            </div>
                                            
                                            <div className="flex items-center gap-2 text-[8px] uppercase tracking-[0.3em]">
                                                {match.type === 'ranked' ? (
                                                    <span className="bg-clip-text text-transparent bg-gradient-to-r from-[#F5D76E] to-[#fff3b0] font-black drop-shadow-[0_0_3px_rgba(245,215,110,0.5)]">Ranked</span>
                                                ) : (
                                                    <span className="text-[#5a6c70]">Normal</span>
                                                )}
                                                <span className="text-white/10">•</span>
                                                <span className="text-[#8b9ba0]/60">{new Date(match.created_at).toLocaleDateString()}</span>
                                            </div>
                                        </div>

                                        <div className="ml-auto flex items-center pr-4">
                                            {match.type === 'ranked' ? (
                                                <div className="flex items-baseline gap-1.5 text-right w-16 justify-end">
                                                    <span 
                                                        className="font-black font-cinzel text-[17px]"
                                                        style={{ 
                                                            color: isWin ? '#F5D76E' : eloDiff < 0 ? '#f87171' : '#64748b',
                                                            textShadow: isWin ? '0 0 15px rgba(245,215,110,0.4)' : eloDiff < 0 ? '0 0 15px rgba(248,113,113,0.4)' : 'none'
                                                        }}
                                                    >
                                                        {eloSign}{eloDiff}
                                                    </span>
                                                    <span className="text-[7.5px] text-[#F5D76E]/50 uppercase tracking-[0.3em] font-bold">ELO</span>
                                                </div>
                                            ) : (
                                                <span className="text-white/10 font-cinzel tracking-wider text-xs pr-2 w-16 text-right">—</span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        </div>
    );
}
