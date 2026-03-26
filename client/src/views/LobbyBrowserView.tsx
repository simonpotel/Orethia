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

    return (
        <LobbyScene>
            <div className="flex flex-col gap-6 w-full max-w-2xl px-4">
                <div className="backdrop-blur-xl bg-black/60 rounded-3xl p-10 border border-[#dfbe73]/30 shadow-[0_0_80px_rgba(0,0,0,0.9)] relative overflow-hidden">
                    {/* Decorative pattern */}
                    <div className="absolute top-0 right-0 w-32 h-32 bg-[#dfbe73]/5 rounded-bl-full pointer-events-none" />
                    
                    <div className="flex items-center justify-between mb-10 relative z-10">
                        <div className="flex flex-col">
                            <h2 className="text-3xl font-cinzel font-bold text-white tracking-[0.2em] uppercase">Battlefronts</h2>
                            <p className="text-[#dfbe73]/60 text-xs font-bold uppercase tracking-[0.3em] mt-1">Lobbies Disponibles</p>
                        </div>
                        <button 
                            onClick={onDisconnect}
                            className="bg-black/40 border border-[#dfbe73]/20 text-[#dfbe73]/80 hover:text-[#dfbe73] hover:border-[#dfbe73] px-4 py-2 rounded-lg transition-all text-[10px] font-bold uppercase tracking-widest"
                        >
                            Déconnexion
                        </button>
                    </div>

                    <div className="relative z-10 max-h-[400px] overflow-y-auto pr-4 custom-scrollbar">
                        {lobbies.length === 0 ? (
                            <div className="bg-[#dfbe73]/5 border border-[#dfbe73]/10 p-10 rounded-2xl text-center">
                                <span className="text-4xl mb-4 block">⚔️</span>
                                <p className="text-[#a8a192] font-cinzel uppercase tracking-[0.2em]">Aucune bataille en cours</p>
                                <p className="text-[#a8a192]/60 text-xs mt-2 font-lato">Attendez qu'un seigneur de guerre crée un royaume...</p>
                            </div>
                        ) : (
                            <div className="grid gap-4">
                                {lobbies.map(lobby => (
                                    <div
                                        key={lobby.id}
                                        className="bg-gradient-to-r from-white/5 to-transparent p-6 rounded-2xl flex justify-between items-center hover:from-white/10 transition-all border border-white/5 hover:border-[#dfbe73]/30 group"
                                    >
                                        <div className="flex items-center gap-6">
                                            <div className="w-12 h-12 bg-black/40 rounded-xl flex items-center justify-center border border-[#dfbe73]/20 group-hover:border-[#dfbe73]/50 transition-colors">
                                                <span className="text-[#dfbe73] font-cinzel font-bold">#{lobby.id}</span>
                                            </div>
                                            <div>
                                                <div className="font-cinzel font-bold text-white tracking-widest text-lg uppercase">Royaume {lobby.id}</div>
                                                <div className="text-sm text-[#a8a192] font-lato flex items-center gap-2">
                                                    <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                                                    {lobby.playerCount} / {lobby.maxPlayers} Guerriers
                                                </div>
                                            </div>
                                        </div>
                                        <Button
                                            variant="gold"
                                            onClick={() => onJoin(lobby.id)}
                                            className="px-8 py-3 font-cinzel tracking-widest"
                                        >
                                            REJOINDRE
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex gap-4 w-full relative z-10">
                    <button 
                        onClick={handleBackToMenu}
                        className="flex-1 bg-black/60 backdrop-blur-md border border-[#dfbe73]/20 text-[#a8a192] hover:text-[#dfbe73] hover:border-[#dfbe73] p-4 rounded-2xl transition-all font-cinzel uppercase tracking-widest text-xs flex items-center justify-center gap-3"
                    >
                         <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7 7-7" />
                        </svg>
                        RETOUR AU MENU
                    </button>
                    <Button
                        variant="gold"
                        onClick={onEnterEditor}
                        className="flex-1 p-4 rounded-2xl font-cinzel text-xs tracking-widest"
                    >
                        FORGE (EDITEUR)
                    </Button>
                </div>
            </div>
        </LobbyScene>
    );
}
