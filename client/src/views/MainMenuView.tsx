import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGameState } from '@/hooks/useGameState';
import { game } from '@/store/gameStore';
import { AppStatus } from '@/store/stateTypes';

export function MainMenuView() {
    const navigate = useNavigate();
    const [showSettings, setShowSettings] = useState(false);

    // Données Joueur
    const selfPlayerId = useGameState(s => s.multiplayer?.selfPlayerId);
    const gold = useGameState(s => s.players?.get(selfPlayerId!)?.gold || 0);

    // Effet d'étincelles (Embers) comme sur la landing page
    const embers = useMemo(() => {
        return Array.from({ length: 30 }).map((_, i) => {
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
        <div className="relative w-full h-screen bg-[#141311] overflow-hidden font-cinzel text-white selection:bg-[#cba85d] selection:text-black">
            
            <style dangerouslySetInnerHTML={{ __html: `
                @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;700;900&family=Lato:wght@300;400;700&display=swap');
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
                .animate-fade-in { animation: fadeIn 1.2s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
                .delay-200 { animation-delay: 200ms; }
                .delay-400 { animation-delay: 400ms; }
                .gold-gradient-btn {
                    background: linear-gradient(to bottom, #dfbe73, #b38e40);
                    color: black; font-weight: 900; letter-spacing: 0.3em;
                    border: 1px solid #f0d494; transition: all 0.3s ease;
                }
                .gold-gradient-btn:hover { filter: brightness(1.15); transform: scale(1.02); }
                .gold-gradient-btn:active { transform: scale(0.98); }
            `}} />

            {/* --- BACKGROUND --- */}
            <div className="absolute inset-0 z-0">
                <img src="/Background.png" className="w-full h-full object-cover opacity-30 blur-[3px]" alt="" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#141311] via-transparent to-[#141311]/80" />
                {embers}
            </div>

            {/* --- MAIN HUD --- */}
            <div className="relative z-10 w-full h-full flex flex-col p-8 sm:p-12">
                
                {/* HUD TOP */}
                <div className="flex justify-between items-start animate-fade-in">
                    {/* Profile Widget */}
                    <div className="flex items-center gap-5 group cursor-pointer">
                        <div className="w-14 h-14 rounded-full border-2 border-[#dfbe73]/50 overflow-hidden bg-black/40 shadow-[0_0_20px_rgba(223,190,115,0.2)]">
                            <img src="/photos/ARRender.png" className="w-full h-full object-cover grayscale opacity-80 group-hover:opacity-100 transition-opacity" alt="Profile" />
                        </div>
                        <div className="flex flex-col">
                            <span className="text-xl font-black tracking-widest text-[#dfbe73] uppercase">Pseudo</span>
                            <span className="text-[10px] tracking-[0.4em] text-white/40 font-bold">Niveau 1</span>
                        </div>
                    </div>

                    {/* Currency & Shop */}
                    <div className="flex items-center gap-6">
                        <div className="flex items-center gap-3 bg-black/40 px-5 py-2 border border-white/5 rounded-sm">
                            <span className="text-xl">🪙</span>
                            <span className="text-lg font-bold tracking-widest">{gold}</span>
                        </div>
                        <button className="gold-gradient-btn px-6 py-2 text-[10px] rounded-sm">BOUTIQUE</button>
                    </div>
                </div>

                {/* CENTER CONTENT */}
                <div className="flex-1 flex flex-col items-center justify-center gap-12 animate-fade-in delay-200">
                    <div className="flex flex-col items-center">
                        <img src="/Logo_title_orethia.svg" className="w-full max-w-xl drop-shadow-[0_0_30px_rgba(203,168,93,0.2)] mb-4" alt="Orethia" />
                        <span className="text-xl md:text-2xl tracking-[0.6em] text-white/60 font-light translate-x-2">SEASONS OF WAR</span>
                    </div>

                    <div className="flex flex-col gap-6 w-full max-w-sm">
                        <button onClick={() => navigate('/game')} className="gold-gradient-btn h-16 text-sm flex items-center justify-center shadow-[0_10px_20px_rgba(179,142,64,0.2)]">
                            PARTIE CLASSÉE
                        </button>
                        <button onClick={() => navigate('/game')} className="gold-gradient-btn h-16 text-sm flex items-center justify-center shadow-[0_10px_20px_rgba(179,142,64,0.2)]">
                            PARTIE AMICALE
                        </button>
                        
                        <div className="h-px bg-white/5 my-4" />
                        
                        <div className="grid grid-cols-2 gap-4">
                            <SecondaryAction onClick={() => setShowSettings(true)} label="PARAMÈTRES" />
                            <SecondaryAction onClick={() => { game.fullDisconnectAndReset(); navigate('/'); }} label="QUITTER" danger />
                        </div>
                    </div>
                </div>

                {/* FOOTER INFO */}
                <div className="flex justify-between items-end opacity-20 text-[9px] tracking-[0.5em] font-bold uppercase animate-fade-in delay-400">
                    <span>ALPHA v0.1.2</span>
                    <span>© {new Date().getFullYear()} ORETHIA STUDIOS</span>
                </div>
            </div>

            {/* SETTINGS OVERLAY */}
            {showSettings && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md animate-fade-in">
                    <div className="bg-[#1a1814] border border-[#3a352a] p-12 max-w-md w-full flex flex-col gap-8 shadow-2xl">
                        <h3 className="text-2xl font-black text-[#dfbe73] tracking-[0.4em] text-center uppercase">OPTIONS</h3>
                        <div className="space-y-6">
                            <div className="flex flex-col gap-3">
                                <span className="text-[10px] text-white/40 tracking-widest font-bold">SONS & MUSIQUES</span>
                                <input type="range" className="accent-[#dfbe73] w-full h-1 bg-white/10 rounded-full appearance-none" />
                            </div>
                        </div>
                        <button onClick={() => setShowSettings(false)} className="gold-gradient-btn py-3 text-xs">FERMER</button>
                    </div>
                </div>
            )}

            <ActiveSessionBanner />
        </div>
    );
}

function SecondaryAction({ label, onClick, danger }: { label: string, onClick: () => void, danger?: boolean }) {
    return (
        <button onClick={onClick} className={`py-2 text-[10px] tracking-[0.3em] font-bold border-b border-transparent transition-all uppercase ${danger ? 'text-red-500/50 hover:text-red-500 hover:border-red-500/20' : 'text-white/30 hover:text-white hover:border-white/10'}`}>
            {label}
        </button>
    );
}

function ActiveSessionBanner() {
    const navigate = useNavigate();
    const status = useGameState(s => s.status);
    const lobbyId = useGameState(s => s.multiplayer?.lobbyId);
    if (status !== AppStatus.IN_LOBBY) return null;

    return (
        <div className="fixed bottom-10 right-10 z-50 animate-fade-in shadow-2xl overflow-hidden group">
            <div className="bg-[#1a1814] border border-[#dfbe73]/30 p-6 flex flex-col gap-4 min-w-[300px] backdrop-blur-xl">
                <div className="absolute inset-0 bg-[#dfbe73]/5 group-hover:bg-[#dfbe73]/10 transition-colors" />
                <div className="relative z-10">
                    <span className="text-[9px] text-[#dfbe73] tracking-[0.4em] font-black uppercase">Session Active</span>
                    <h4 className="text-white font-bold tracking-widest">ROYAUME #{lobbyId}</h4>
                    <div className="flex gap-4 mt-4">
                        <button onClick={() => game.fullDisconnectAndReset()} className="text-[9px] text-white/30 hover:text-white tracking-widest font-bold uppercase transition-colors">ABANDONNER</button>
                        <button onClick={() => navigate('/game')} className="gold-gradient-btn px-6 py-2 text-[9px]">REJOINDRE</button>
                    </div>
                </div>
            </div>
        </div>
    );
}
