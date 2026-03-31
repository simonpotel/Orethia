import { useState } from 'react';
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
                        <h1 className="text-4xl md:text-5xl font-black text-white tracking-[0.3em] uppercase drop-shadow-2xl font-cinzel">Battlefronts</h1>
                        <div className="h-px w-16 bg-gradient-to-l from-transparent to-[#b38e40]/50" />
                    </div>
                    <p className="text-[#b38e40] text-[10px] font-bold uppercase tracking-[0.8em] translate-x-1 font-cinzel">Available Realms</p>
                </div>

                {/* Main Container */}
                <div className="medieval-scroll p-1 flex flex-col h-[600px] shadow-[0_0_120px_rgba(0,0,0,0.8)] relative overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-b from-[#b38e40]/10 via-transparent to-transparent pointer-events-none" />
                    
                    <div className="p-8 pb-4 flex items-center justify-between border-b border-[#b38e40]/20 relative z-10">
                        <div className="flex items-center gap-3">
                            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                            <span className="text-[10px] text-white/40 font-bold uppercase tracking-widest">{lobbies.length} Realms Discovered</span>
                        </div>
                        <button 
                            onClick={onDisconnect}
                            className="group flex items-center gap-2 text-[#dfbe73]/60 hover:text-[#dfbe73] transition-all px-4 py-2 text-[9px] font-black uppercase tracking-widest border border-transparent hover:border-[#b38e40]/20 rounded-lg"
                        >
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
                            <div className="flex flex-col">
                                {lobbies.map(lobby => (
                                    <div
                                        key={lobby.id}
                                        className="py-6 flex items-center justify-between border-b border-[#b38e40]/10 group hover:bg-[#b38e40]/5 transition-colors px-4"
                                    >
                                        <div className="flex items-center gap-6">
                                            <div className="flex items-center justify-center w-10 h-10 border border-[#b38e40]/30 text-[#8b4513] font-black text-sm italic font-cinzel bg-black/5">
                                                #{lobby.id}
                                            </div>

                                            <div className="flex flex-col gap-1">
                                                <h3 className="font-black text-[#dfbe73] tracking-widest text-lg uppercase font-cinzel">
                                                    Domaine de Bataille
                                                </h3>
                                                <div className="flex items-center gap-4">
                                                    <div className="flex items-center gap-2">
                                                        <div className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.4)]" />
                                                        <span className="text-[9px] text-white/40 font-bold uppercase tracking-widest">En Recrutement</span>
                                                    </div>
                                                    <div className="w-px h-2 bg-[#b38e40]/20" />
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-[9px] text-[#b38e40] font-black uppercase tracking-widest">Guerriers:</span>
                                                        <span className="text-[10px] text-white/80 font-bold tracking-widest">
                                                            {lobby.playerCount} / {lobby.maxPlayers}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <button
                                            onClick={() => onJoin(lobby.id)}
                                            className="gold-button-engraved px-8 py-2 text-[10px]"
                                        >
                                            REJOINDRE
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="p-8 border-t border-[#b38e40]/20 bg-black/5 relative z-10 flex gap-6">
                        <button 
                            onClick={handleBackToMenu}
                            className="flex-1 bg-black/5 border border-[#b38e40]/30 text-[#4a3a2a]/60 hover:text-[#8b4513] hover:bg-[#b38e40]/5 rounded-sm transition-all duration-500 font-bold uppercase tracking-[0.3em] text-[10px] h-14 flex items-center justify-center gap-4 group"
                        >
                            Withdraw
                        </button>
                        <button
                            onClick={onEnterEditor}
                            className="gold-button-engraved flex-1 rounded-sm text-[10px] h-14 font-black tracking-[0.4em]"
                        >
                            FORGE REALM
                        </button>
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
