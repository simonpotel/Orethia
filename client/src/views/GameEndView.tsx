import { useGameState } from '@/hooks/useGameState';
import { game } from '@/store/gameStore';
import { AppStatus } from '@/store/stateTypes';
import { LobbyScene } from '@/components/lobby/LobbyScene';

export function GameEndView() {
    const gameState = useGameState();
    const isWinner = gameState.winnerId === gameState.multiplayer.selfPlayerId;

    const handleBackToLobby = () => {
        game.updateState(s => {
            s.status = AppStatus.CONNECTED;
            s.winnerId = null;
            s.gameStarted = false;
            s.multiplayer.lobbyId = null;
        });
    };

    return (
        <LobbyScene hideLogo hideUI>
            <div className="medieval-scroll p-12 shadow-2xl flex flex-col items-center gap-8 max-w-lg w-full animate-scale-in relative z-10">
                <div className="flex flex-col items-center gap-2">
                    <span className="text-[10px] text-[#8b4513]/60 tracking-[0.5em] font-black uppercase font-cinzel">Résultat</span>
                    <h1 className={`${isWinner ? 'text-green-800' : 'text-red-800'} text-6xl font-black tracking-[0.2em] uppercase font-cinzel drop-shadow-sm`}>
                        {isWinner ? "Victoire" : "Défaite"}
                    </h1>
                </div>

                <div className="w-full h-px bg-[#b38e40]/20" />

                <div className="text-xl mb-4 flex flex-col items-center gap-3 font-cinzel">
                    <p className="text-[#4a3a2a]/60 tracking-widest uppercase text-xs font-bold">Le Trône est occupé par</p>
                    <p className="text-[#8b4513] font-black text-2xl uppercase tracking-widest">Joueur {gameState.winnerId}</p>
                    <p className="text-[#4a3a2a]/40 text-[9px] uppercase tracking-[0.4em] font-bold">Guerrier {gameState.multiplayer.selfPlayerId}</p>
                </div>

                <button 
                    onClick={handleBackToLobby}
                    className="gold-button-engraved w-full h-16 text-[10px] font-black tracking-[0.4em]"
                >
                    RETOUR AU ROYAUME
                </button>
            </div>
        </LobbyScene>
    );
}
