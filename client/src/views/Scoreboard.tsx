import { useState, useEffect } from 'react';
import { game } from '@/store/gameStore';

export function Scoreboard() {
    const [isVisible, setIsVisible] = useState(false);
    // In a real implementation, we would subscribe to game state to get the list of players
    // const [players, setPlayers] = useState([]); 

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Tab') {
                e.preventDefault();
                setIsVisible(true);
            }
        };

        const handleKeyUp = (e: KeyboardEvent) => {
            if (e.key === 'Tab') {
                setIsVisible(false);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
        };
    }, []);

    if (!isVisible) return null;

    return (
        <div className="absolute inset-0 z-[2000] flex items-center justify-center pointer-events-none">
            <div className="bg-[#0f1610]/95 backdrop-blur-md border border-[#3a3a2e] p-8 rounded-xl shadow-2xl min-w-[600px] pointer-events-auto">
                <div className="flex items-center justify-center mb-6 relative">
                    <TrophyIcon className="w-8 h-8 text-amber-500 absolute left-0" />
                    <h2 className="text-2xl text-amber-500 font-serif text-center">Tableau des Scores</h2>
                </div>

                <table className="w-full text-left text-gray-300">
                    <thead className="border-b border-[#3a3a2e] text-amber-500/80">
                        <tr>
                            <th className="pb-3 pl-4 font-serif">Joueur</th>
                            <th className="pb-3 font-serif">Ping</th>
                            <th className="pb-3 font-serif">Score</th>
                            <th className="pb-3 font-serif">K / D / A</th>
                        </tr>
                    </thead>
                    <tbody className="text-sm">
                        {/* MOCK ROW FOR SELF */}
                        <tr className="bg-white/5 hover:bg-white/10 transition-colors">
                            <td className="py-3 pl-4 flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-amber-900/50 border border-amber-500/50 flex items-center justify-center">
                                    <UserIcon className="w-4 h-4 text-amber-500" />
                                </div>
                                <span className="font-bold text-white">Vous <span className="text-xs text-gray-500 font-normal">(Lobby #{game.state.multiplayer.lobbyId})</span></span>
                            </td>
                            <td className="py-3 text-green-400 font-mono">12 ms</td>
                            <td className="py-3 font-mono text-amber-400">1,250</td>
                            <td className="py-3 font-mono text-gray-400">3 / 0 / 2</td>
                        </tr>
                    </tbody>
                </table>
                <div className="mt-4 text-center text-xs text-gray-600 font-mono">
                    Maintenez TAB pour afficher
                </div>
            </div>
        </div>
    );
}

const TrophyIcon = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <path d="M8 21h8" /><path d="M12 17v4" /><path d="M7 4h10" /><path d="M17 4v8a5 5 0 0 1-10 0V4" /><path d="M5 9v1a2 2 0 0 0 2 2" /><path d="M19 11v-1a2 2 0 0 0-2-2" />
    </svg>
);

const UserIcon = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
    </svg>
);
