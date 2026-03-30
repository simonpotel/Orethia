import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import type { LobbyInfo } from '@/network/client/messageTypes';
import { LobbyScene } from '@/components/lobby/LobbyScene';
import { useNavigate } from 'react-router-dom';

interface LobbyBrowserViewProps {
    lobbies: LobbyInfo[];
    onJoin: (lobbyId: number) => void;
    onDisconnect: () => void;
    onEnterEditor: () => void;
}

export function LobbyBrowserView({ lobbies, onJoin, onDisconnect, onEnterEditor }: LobbyBrowserViewProps) {
    const navigate = useNavigate();
    const [isExiting, setIsExiting] = useState(false);

    const handleBackToMenu = () => {
        setIsExiting(true);
        setTimeout(() => {
            onDisconnect();
            navigate('/menu');
        }, 450);
    };

    return (
        <LobbyScene hideLogo>
            <style dangerouslySetInnerHTML={{ __html: `
                @keyframes fadeIn { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
                @keyframes pulse-gold { 0% { box-shadow: 0 0 0 0 rgba(223, 190, 115, 0.4); } 70% { box-shadow: 0 0 0 10px rgba(223, 190, 115, 0); } 100% { box-shadow: 0 0 0 0 rgba(223, 190, 115, 0); } }
                .pulse-gold { animation: pulse-gold 2s infinite; }
                .custom-scrollbar::-webkit-scrollbar { width: 4px; }
                .custom-scrollbar::-webkit-scrollbar-track { background: rgba(255, 255, 255, 0.02); borderRadius: 10px; }
                .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(223, 190, 115, 0.2); borderRadius: 10px; }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(223, 190, 115, 0.4); }
            `}} />

            <div className={`relative z-10 flex flex-col gap-8 w-full max-w-2xl px-6 font-cinzel mt-12 mb-12 ${isExiting ? 'animate-fade-out' : 'animate-fade-in'}`}>
                
                {/* Header Section */}
                <div className={`flex flex-col items-center gap-4 ${isExiting ? 'animate-fade-out' : 'animate-fade-in'}`}>
                    <div className="flex items-center gap-6">
                        <div className="h-px w-16 bg-gradient-to-r from-transparent to-[#dfbe73]/30" />
                        <h1 className="text-4xl md:text-5xl font-black text-white tracking-[0.3em] uppercase drop-shadow-2xl">Battlefronts</h1>
                        <div className="h-px w-16 bg-gradient-to-l from-transparent to-[#dfbe73]/30" />
                    </div>
                    <p className="text-[#dfbe73]/60 text-[10px] font-bold uppercase tracking-[0.8em] translate-x-1">Available Realms</p>
                </div>

                {/* Main Container */}
                <div className={`backdrop-blur-2xl bg-black/40 rounded-[2.5rem] p-1 border border-[#dfbe73]/10 shadow-[0_0_120px_rgba(0,0,0,0.8)] relative overflow-hidden flex flex-col h-[600px] ${isExiting ? 'animate-slide-out-down' : 'animate-slide-in-up'}`}>
                    <div className="absolute inset-0 bg-gradient-to-b from-[#dfbe73]/5 via-transparent to-transparent pointer-events-none" />
                    
                    <div className="p-8 pb-4 flex items-center justify-between border-b border-white/5 relative z-10">
                        <div className="flex items-center gap-3">
                            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse shadow-[0_0_10px_rgba(34,197,94,0.5)]" />
                            <span className="text-[10px] text-white/40 font-bold uppercase tracking-widest">{lobbies.length} Realms Discovered</span>
                        </div>
                        <button 
                            onClick={onDisconnect}
                            className="group flex items-center gap-2 text-[#dfbe73]/40 hover:text-[#dfbe73] transition-all px-4 py-2 text-[9px] font-black uppercase tracking-widest border border-transparent hover:border-[#dfbe73]/20 rounded-lg"
                        >
                            <svg className="w-3 h-3 opacity-60 group-hover:rotate-180 transition-transform duration-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                            </svg>
                            Abandon
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto px-8 py-6 custom-scrollbar space-y-6 relative z-10">
                        {lobbies.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center space-y-8 py-12 opacity-40">
                                <div className="relative">
                                    <div className="absolute inset-0 blur-3xl bg-[#dfbe73]/10 rounded-full animate-pulse" />
                                    <span className="text-7xl relative z-10">⚔️</span>
                                </div>
                                <div className="text-center space-y-2">
                                    <p className="text-white text-sm font-bold tracking-[0.4em] uppercase">The Front is Quiet</p>
                                    <p className="text-[#a8a192] text-[9px] font-bold tracking-widest uppercase">Waiting for a Lord to forge a new realm...</p>
                                </div>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-4">
                                {lobbies.map(lobby => (
                                    <div
                                        key={lobby.id}
                                        className="group relative bg-white/5 hover:bg-white/[0.08] transition-all duration-500 rounded-3xl p-6 border border-white/5 hover:border-[#dfbe73]/40 flex items-center justify-between overflow-hidden"
                                    >
                                        <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-[#dfbe73]/0 via-[#dfbe73]/40 to-[#dfbe73]/0 opacity-0 group-hover:opacity-100 transition-opacity" />
                                        
                                        <div className="flex items-center gap-8 relative z-10">
                                            <div className="relative">
                                                <div className="w-16 h-16 bg-black/40 rounded-2xl flex items-center justify-center border border-white/10 group-hover:border-[#dfbe73]/30 transition-all shadow-inner group-hover:scale-105 duration-500">
                                                    <span className="text-[#dfbe73] text-xl font-black italic">#{lobby.id}</span>
                                                </div>
                                            </div>

                                            <div className="space-y-1">
                                                <div className="font-black text-white tracking-[0.15em] text-xl uppercase group-hover:text-[#dfbe73] transition-colors duration-500">Realm of Battle</div>
                                                <div className="flex items-center gap-4">
                                                    <div className="text-[10px] text-[#a8a192] font-bold tracking-[0.2em] flex items-center gap-2 uppercase">
                                                        <span className="text-[#dfbe73]/60">Status:</span>
                                                        <span className="text-white/80">Recruiting</span>
                                                    </div>
                                                    <div className="h-3 w-px bg-white/10" />
                                                    <div className="text-[10px] text-[#a8a192] font-bold tracking-[0.2em] flex items-center gap-2 uppercase">
                                                        <span className="text-[#dfbe73]/60">Warriors:</span>
                                                        <span className={lobby.playerCount === lobby.maxPlayers ? 'text-red-400' : 'text-white'}>
                                                            {lobby.playerCount} <span className="text-white/30 text-[8px]">/</span> {lobby.maxPlayers}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <Button
                                            variant="gold"
                                            onClick={() => onJoin(lobby.id)}
                                            className="px-10 py-3 text-[10px] uppercase font-bold tracking-[0.3em] overflow-hidden group-hover:shadow-[0_0_20px_rgba(223,190,115,0.2)]"
                                        >
                                            <span className="relative z-10">JOINDRE</span>
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="p-8 border-t border-white/5 bg-black/20 backdrop-blur-md relative z-10 flex gap-6">
                        <button 
                            onClick={handleBackToMenu}
                            className="flex-1 bg-white/5 border border-white/5 text-white/40 hover:text-white hover:border-[#dfbe73]/30 hover:bg-[#dfbe73]/5 rounded-2xl transition-all duration-500 font-bold uppercase tracking-[0.3em] text-[10px] h-14 flex items-center justify-center gap-4 group"
                        >
                             <svg className="w-4 h-4 transition-transform group-hover:-translate-x-2 opacity-40 group-hover:opacity-100" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7 7-7" />
                            </svg>
                            Withdraw
                        </button>
                        <Button
                            variant="gold"
                            onClick={onEnterEditor}
                            className="flex-1 rounded-2xl text-[10px] h-14 font-black tracking-[0.4em]"
                        >
                            FORGE REALM
                        </Button>
                    </div>
                </div>

                {/* Ambient Decorative Text */}
                <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 text-white/5 font-black text-8xl pointer-events-none select-none italic uppercase">
                    Glory
                </div>
            </div>
        </LobbyScene>
    );
}
