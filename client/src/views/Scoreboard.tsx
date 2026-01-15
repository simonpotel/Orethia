import { useState, useEffect } from 'react';
import { game } from '@/store/gameStore';
import { TrophyIcon, UserIcon } from '@/views/GameIcons';

export function Scoreboard() {
    const [isVisible, setIsVisible] = useState(false);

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
        // Scoreboard
        <div className="absolute top-12 left-12 z-[2000] pointer-events-none">
            <div className="bg-[#0f1610]/95 backdrop-blur-md border border-[#3a3a2e] p-6 rounded-xl shadow-2xl min-w-[500px] pointer-events-auto">
                <div className="flex items-center gap-4 mb-4 pb-4 border-b border-[#3a3a2e]">
                    <TrophyIcon className="w-6 h-6 text-amber-500" />
                    <h2 className="text-xl text-amber-500 font-serif">Tableau des Scores</h2>
                </div>

                <table className="w-full text-left text-gray-300">
                    <thead className="text-amber-500/80 text-xs uppercase tracking-wider">
                        <tr>
                            <th className="pb-2 pl-2">Joueur</th>
                            <th className="pb-2">Ping</th>
                            <th className="pb-2">Score</th>
                            <th className="pb-2">K/D/A</th>
                        </tr>
                    </thead>
                    <tbody className="text-sm">
                        {/* MOCK ROW FOR SELF */}
                        <tr className="bg-white/5 hover:bg-white/10 transition-colors rounded">
                            <td className="py-2 pl-2 flex items-center gap-2">
                                <div className="w-6 h-6 rounded-full bg-amber-900/50 border border-amber-500/50 flex items-center justify-center">
                                    <UserIcon className="w-3 h-3 text-amber-500" />
                                </div>
                                <span className="font-bold text-white">Vous <span className="text-[10px] text-gray-500 font-normal ml-1">#{game.state.multiplayer.lobbyId}</span></span>
                            </td>
                            <td className="py-2 text-green-400 font-mono text-xs">12 ms</td>
                            <td className="py-2 font-mono text-amber-400 font-bold">1,250</td>
                            <td className="py-2 font-mono text-gray-400 text-xs">3 / 0 / 2</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    );
}
