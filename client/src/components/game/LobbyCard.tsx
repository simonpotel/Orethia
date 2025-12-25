import { Button } from '@/components/ui/Button';
import type { LobbyInfo } from '@/network/client/messageTypes';

interface LobbyCardProps {
    lobby: LobbyInfo;
    onJoin: (lobbyId: number) => void;
}

const seasonThemes = [
    {
        name: 'Winter',
        emoji: '❄️',
        borderHover: 'hover:border-blue-400/50',
        shadowHover: 'hover:shadow-[0_0_25px_rgba(96,165,250,0.15)]',
        bgGradient: 'from-blue-500/10 to-indigo-500/10',
        idGradient: 'from-blue-500 to-indigo-600',
        textHover: 'group-hover:text-blue-200',
        button: '!bg-blue-600 hover:!bg-blue-500 shadow-[0_0_15px_rgba(37,99,235,0.3)] hover:shadow-[0_0_20px_rgba(37,99,235,0.5)]',
        lineGradient: 'via-blue-500/30'
    },
    {
        name: 'Spring',
        emoji: '🌸',
        borderHover: 'hover:border-green-400/50',
        shadowHover: 'hover:shadow-[0_0_25px_rgba(74,222,128,0.15)]',
        bgGradient: 'from-purple-500/10 to-green-500/10',
        idGradient: 'from-purple-500 to-green-600',
        textHover: 'group-hover:text-green-200',
        button: '!bg-green-600 hover:!bg-green-500 shadow-[0_0_15px_rgba(22,163,74,0.3)] hover:shadow-[0_0_20px_rgba(22,163,74,0.5)]',
        lineGradient: 'via-green-500/30'
    },
    {
        name: 'Summer',
        emoji: '☀️',
        borderHover: 'hover:border-yellow-400/50',
        shadowHover: 'hover:shadow-[0_0_25px_rgba(250,204,21,0.15)]',
        bgGradient: 'from-yellow-500/10 to-orange-500/10',
        idGradient: 'from-yellow-400 to-orange-600',
        textHover: 'group-hover:text-yellow-200',
        button: '!bg-yellow-500 hover:!bg-yellow-400 shadow-[0_0_15px_rgba(249,115,22,0.3)] hover:shadow-[0_0_20px_rgba(249,115,22,0.5)]',
        lineGradient: 'via-yellow-500/30'
    },
    {
        name: 'Autumn',
        emoji: '🍂',
        borderHover: 'hover:border-red-500/50',
        shadowHover: 'hover:shadow-[0_0_25px_rgba(239,68,68,0.15)]',
        bgGradient: 'from-orange-500/10 to-red-500/10',
        idGradient: 'from-orange-500 to-red-600',
        textHover: 'group-hover:text-red-200',
        button: '!bg-red-600 hover:!bg-red-500 shadow-[0_0_15px_rgba(220,38,38,0.3)] hover:shadow-[0_0_20px_rgba(220,38,38,0.5)]',
        lineGradient: 'via-red-500/30'
    }
];

export function LobbyCard({ lobby, onJoin }: LobbyCardProps) {
    const isFull = lobby.playerCount >= lobby.maxPlayers;
    const seasonIndex = lobby.id % 4;
    const theme = seasonThemes[seasonIndex];

    return (
        <div className={`relative group overflow-hidden rounded-xl bg-gray-900/80 backdrop-blur-md border border-gray-700/50 p-5 transition-all duration-300 hover:transform hover:-translate-y-1 ml-4 ${theme.borderHover} ${theme.shadowHover}`}>
            <div className={`absolute inset-0 bg-gradient-to-br ${theme.bgGradient} opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none`} />

            <div className="relative z-10 flex justify-between items-center">
                <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-3">
                        <div className={`h-8 w-8 rounded-full bg-gradient-to-br ${theme.idGradient} flex items-center justify-center text-xs font-bold text-white shadow-lg`}>
                            #{lobby.id}
                        </div>
                        <h3 className={`text-lg font-bold text-white ${theme.textHover} transition-colors flex items-center gap-2`}>
                            Lobby {lobby.id} <span className="opacity-80 text-base" title={theme.name}>{theme.emoji}</span>
                        </h3>
                    </div>

                    <div className="flex items-center gap-2 text-sm text-gray-400 mt-2 ml-1">
                        <div className="flex items-center gap-1.5">
                            <span className={`w-2 h-2 rounded-full ${isFull ? 'bg-red-500' : 'bg-green-500'} shadow-[0_0_8px_currentColor]`} />
                            <span>
                                <span className={isFull ? 'text-red-400' : 'text-green-400 font-medium'}>
                                    {lobby.playerCount}
                                </span>
                                <span className="text-gray-600 mx-1">/</span>
                                <span>{lobby.maxPlayers}</span>
                                <span className="ml-1 text-xs uppercase tracking-wider opacity-60">Players</span>
                            </span>
                        </div>
                    </div>
                </div>

                <div className="flex items-center">
                    <Button
                        onClick={() => onJoin(lobby.id)}
                        disabled={isFull}
                        className={`
                            relative overflow-hidden transition-all duration-300
                            ${isFull
                                ? '!bg-gray-700/50 text-gray-500 cursor-not-allowed'
                                : `${theme.button} text-white active:scale-95`
                            }
                        `}
                    >
                        {isFull ? 'Full' : 'Join Game'}
                    </Button>
                </div>
            </div>

            {/* Decoratiive line at bottom */}
            <div className={`absolute bottom-0 left-0 h-0.5 w-full bg-gradient-to-r from-transparent ${theme.lineGradient} to-transparent scale-x-0 group-hover:scale-x-100 transition-transform duration-500 ease-out`} />
        </div>
    );
}
