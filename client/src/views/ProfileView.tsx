import { useAuth } from '@/hooks/useAuth';
import { Avatar } from '@/components/ui/Avatar';
import { ParticlesWrapper } from '@/components/ui/UIParticle';

export function ProfileView() {
    const { user } = useAuth();

    if (!user) return null;

    const totalRanked = (user.ranked_wins || 0) + (user.ranked_losses || 0);
    const rankedWinRate = totalRanked > 0 ? Math.round(((user.ranked_wins || 0) / totalRanked) * 100) : 0;
    const totalNormal = (user.unranked_wins || 0) + (user.unranked_losses || 0);
    const normalWinRate = totalNormal > 0 ? Math.round(((user.unranked_wins || 0) / totalNormal) * 100) : 0;

    return (
        <div className="w-full h-full flex flex-col items-center justify-center p-6 lg:p-12 overflow-y-auto animate-in fade-in duration-500">
            <div className="w-full max-w-4xl bg-[#111618] border border-[#314245] rounded-sm p-8 shadow-2xl relative">
                <div className="absolute inset-0 pointer-events-none opacity-20 mix-blend-overlay"></div>
                <div className="flex flex-col md:flex-row items-center gap-8 border-b border-[#314245] pb-8 mb-8 relative z-10">
                    <ParticlesWrapper theme="gold" density={20} alwaysOn>
                        <Avatar
                            src={user.avatar || "/avatars/healer.webp"}
                            alt={user.pseudo}
                            shape="circle"
                            borderVariant="gold"
                            className="w-32 h-32"
                        />
                    </ParticlesWrapper>
                    <div className="flex-1 text-center md:text-left">
                        <h1 className="text-4xl font-cinzel font-bold text-[#F5D76E] tracking-[0.1em] drop-shadow-[0_0_10px_rgba(245,215,110,0.3)] uppercase">{user.pseudo}</h1>
                        <p className="text-[#8b9ba0] mt-2 tracking-widest uppercase text-sm">Joined {new Date(user.created_at).toLocaleDateString()}</p>
                    </div>
                    <div className="text-center bg-[#263335] border border-[#314245] rounded-sm p-4 min-w-[150px] shadow-inner">
                        <p className="text-[#8b9ba0] tracking-widest text-[10px] uppercase mb-1">Current Elo</p>
                        <p className="text-3xl font-bold font-cinzel text-white drop-shadow-[0_0_5px_rgba(255,255,255,0.5)]">{user.elo || 1000}</p>
                    </div>
                    <div className="text-center bg-[#263335] border border-[#f5d76e]/50 rounded-sm p-4 min-w-[150px] shadow-[0_0_15px_rgba(245,215,110,0.1)]">
                        <p className="text-[#F5D76E] tracking-widest text-[10px] uppercase mb-1">Global Rank</p>
                        <p className="text-3xl font-bold font-cinzel text-[#F5D76E] drop-shadow-[0_0_5px_rgba(245,215,110,0.5)]">#{user.rank || 'N/A'}</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 relative z-10">
                    <div className="bg-[#080c0e]/50 border border-[#314245]/50 rounded-sm p-6 hover:border-[#F5D76E]/30 transition-colors">
                        <h2 className="text-[#f4eef5] font-cinzel text-xl tracking-[0.15em] border-b border-[#314245] pb-3 mb-4 uppercase">Ranked Statistics</h2>
                        <div className="flex justify-between items-center mb-3">
                            <span className="text-[#8b9ba0] text-sm uppercase tracking-wider">Matches Played</span>
                            <span className="text-white font-bold">{totalRanked}</span>
                        </div>
                        <div className="flex justify-between items-center mb-3">
                            <span className="text-[#8b9ba0] text-sm uppercase tracking-wider">Victories</span>
                            <span className="text-[#60a5fa] font-bold">{user.ranked_wins || 0}</span>
                        </div>
                        <div className="flex justify-between items-center mb-3">
                            <span className="text-[#8b9ba0] text-sm uppercase tracking-wider">Defeats</span>
                            <span className="text-[#d94848] font-bold">{user.ranked_losses || 0}</span>
                        </div>
                        <div className="flex justify-between items-center border-t border-[#314245]/50 pt-3 mt-3">
                            <span className="text-[#8b9ba0] text-sm uppercase tracking-wider">Win Rate</span>
                            <span className="text-[#F5D76E] font-bold">{rankedWinRate}%</span>
                        </div>
                    </div>

                    <div className="bg-[#080c0e]/50 border border-[#314245]/50 rounded-sm p-6 hover:border-[#F5D76E]/30 transition-colors">
                        <h2 className="text-[#f4eef5] font-cinzel text-xl tracking-[0.15em] border-b border-[#314245] pb-3 mb-4 uppercase">Normal Statistics</h2>
                        <div className="flex justify-between items-center mb-3">
                            <span className="text-[#8b9ba0] text-sm uppercase tracking-wider">Matches Played</span>
                            <span className="text-white font-bold">{totalNormal}</span>
                        </div>
                        <div className="flex justify-between items-center mb-3">
                            <span className="text-[#8b9ba0] text-sm uppercase tracking-wider">Victories</span>
                            <span className="text-[#60a5fa] font-bold">{user.unranked_wins || 0}</span>
                        </div>
                        <div className="flex justify-between items-center mb-3">
                            <span className="text-[#8b9ba0] text-sm uppercase tracking-wider">Defeats</span>
                            <span className="text-[#d94848] font-bold">{user.unranked_losses || 0}</span>
                        </div>
                        <div className="flex justify-between items-center border-t border-[#314245]/50 pt-3 mt-3">
                            <span className="text-[#8b9ba0] text-sm uppercase tracking-wider">Win Rate</span>
                            <span className="text-[#F5D76E] font-bold">{normalWinRate}%</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
