import { useMemo } from 'react';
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

    const handleBackToMenu = () => {
        onDisconnect();
        navigate('/menu');
    };

    // Effet d'étincelles (Embers) pour la cohérence thématique
    const embers = useMemo(() => {
        return Array.from({ length: 25 }).map((_, i) => {
            const size = Math.random() * 3 + 1;
            const left = Math.random() * 100;
            const duration = Math.random() * 5 + 4;
            const delay = Math.random() * 5;
            return (
                <div key={i} className="ember" style={{
                    left: `${left}%`, width: `${size}px`, height: `${size}px`,
                    animationDuration: `${duration}s`, animationDelay: `${delay}s`
                }} />
            );
        });
    }, []);

    return (
        <LobbyScene>
            <style dangerouslySetInnerHTML={{ __html: `
                @keyframes floatUp {
                    0% { transform: translateY(0) translateX(0) scale(1); opacity: 0; }
                    10% { opacity: 0.8; }
                    90% { opacity: 0.8; }
                    100% { transform: translateY(-100vh) translateX(20px) scale(0.5); opacity: 0; }
                }
                .ember {
                    position: absolute; bottom: -20px; border-radius: 50%;
                    background: radial-gradient(circle, #ffaa00 0%, #ff5500 50%, rgba(255,85,0,0) 100%);
                    pointer-events: none; animation: floatUp linear infinite; opacity: 0;
                }
                @keyframes fadeIn { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
                .animate-fade-in { animation: fadeIn 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
            `}} />

            {/* Background Embers */}
            <div className="absolute inset-0 pointer-events-none z-0">
                {embers}
            </div>

            <div className="relative z-10 flex flex-col gap-6 w-full max-w-lg px-4 font-cinzel animate-fade-in">
                
                {/* Header Branding */}
                <div className="flex flex-col items-center gap-2 mb-0">
                    <img src="/Logo_title_orethia.svg" className="h-8 w-auto opacity-60 drop-shadow-[0_0_15px_rgba(203,168,93,0.3)]" alt="Orethia" />
                </div>

                <div className="backdrop-blur-xl bg-black/60 rounded-3xl p-8 border border-[#dfbe73]/20 shadow-[0_0_80px_rgba(0,0,0,0.8)] relative overflow-hidden">
                    {/* Atmospheric Glow */}
                    <div className="absolute -top-10 -right-10 w-64 h-64 bg-[#dfbe73]/5 rounded-full blur-[60px] pointer-events-none" />
                    
                    <div className="flex items-center justify-between mb-8 relative z-10 border-b border-white/5 pb-6">
                        <div className="flex flex-col">
                            <h2 className="text-3xl font-black text-white tracking-[0.2em] uppercase drop-shadow-lg">Battlefronts</h2>
                            <p className="text-[#dfbe73] text-[9px] font-bold uppercase tracking-[0.6em] mt-1 translate-x-1">Royaumes Disponibles</p>
                        </div>
                        <button 
                            onClick={onDisconnect}
                            className="bg-black/40 border border-[#dfbe73]/20 text-[#dfbe73]/60 hover:text-[#dfbe73] hover:border-[#dfbe73] px-6 py-2 rounded transition-all text-[9px] font-black uppercase tracking-widest"
                        >
                            DÉCONNEXION
                        </button>
                    </div>

                    <div className="relative z-10 max-h-[450px] overflow-y-auto pr-4 custom-scrollbar space-y-4">
                        {lobbies.length === 0 ? (
                            <div className="bg-white/5 border border-white/5 p-16 rounded-2xl text-center">
                                <span className="text-5xl mb-6 block drop-shadow-md">⚔️</span>
                                <p className="text-white/60 text-sm font-bold tracking-[0.3em] uppercase">Aucun combat en cours</p>
                                <p className="text-[#a8a192] text-[10px] mt-4 font-lato tracking-widest opacity-40 uppercase">Attendez qu'un seigneur de guerre crée un royaume...</p>
                            </div>
                        ) : (
                            lobbies.map(lobby => (
                                <div
                                    key={lobby.id}
                                    className="bg-white/5 p-6 rounded-2xl flex justify-between items-center hover:bg-white/10 transition-all border border-white/5 hover:border-[#dfbe73]/30 group shadow-md"
                                >
                                    <div className="flex items-center gap-6">
                                        <div className="w-12 h-12 bg-black/60 rounded-xl flex items-center justify-center border border-[#dfbe73]/10 group-hover:border-[#dfbe73]/50 transition-all shadow-inner">
                                            <span className="text-[#dfbe73] text-lg font-black">#{lobby.id}</span>
                                        </div>
                                        <div>
                                            <div className="font-black text-white tracking-[0.1em] text-lg uppercase group-hover:text-[#dfbe73] transition-colors">ROYAUME {lobby.id}</div>
                                            <div className="text-[9px] text-[#a8a192] font-bold tracking-[0.2em] flex items-center gap-2 mt-0.5 uppercase">
                                                <span className="w-1 h-1 rounded-full bg-green-500 shadow-[0_0_10px_#22c55e]" />
                                                {lobby.playerCount} / {lobby.maxPlayers} Guerriers
                                            </div>
                                        </div>
                                    </div>
                                    <Button
                                        variant="gold"
                                        onClick={() => onJoin(lobby.id)}
                                        className="px-8 py-2.5 text-[10px]"
                                    >
                                        REJOINDRE
                                    </Button>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Footer Buttons */}
                <div className="flex gap-6 w-full relative z-10 h-16">
                    <button 
                        onClick={handleBackToMenu}
                        className="flex-1 bg-black/40 backdrop-blur-md border border-white/5 text-white/40 hover:text-white hover:border-white/20 rounded-xl transition-all font-black uppercase tracking-[0.3em] text-[10px] flex items-center justify-center gap-4 group"
                    >
                         <svg className="w-4 h-4 transition-transform group-hover:-translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7 7-7" />
                        </svg>
                        RETOUR AU MENU
                    </button>
                    <Button
                        variant="gold"
                        onClick={onEnterEditor}
                        className="flex-1 rounded-xl text-[10px]"
                    >
                        FORGE (EDITEUR)
                    </Button>
                </div>
            </div>
        </LobbyScene>
    );
}
