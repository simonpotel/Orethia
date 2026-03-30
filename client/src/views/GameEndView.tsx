import { useGameState } from '@/hooks/useGameState';
import { game } from '@/store/gameStore';
import { AppStatus } from '@/store/stateTypes';
import { Button } from '@/components/ui/Button';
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
            <div className="flex flex-col items-center justify-center text-white animate-fade-in relative z-10 w-full max-w-lg bg-black/60 backdrop-blur-xl p-12 rounded-3xl border border-[#dfbe73]/30 shadow-2xl">
                <h1 className={`${isWinner ? 'text-green-500' : 'text-red-500'} text-6xl font-black mb-4 tracking-[0.2em] uppercase font-cinzel drop-shadow-[0_0_20px_rgba(0,0,0,0.5)]`}>
                    {isWinner ? "Victoire" : "Défaite"}
                </h1>

                <div className="text-xl mb-12 flex flex-col items-center gap-2 font-cinzel">
                    <p className="text-white/60 tracking-widest uppercase text-sm">Gagnant: Joueur {gameState.winnerId}</p>
                    <p className="text-[#dfbe73]/40 text-[10px] uppercase tracking-[0.4em]">Vous étiez le Joueur {gameState.multiplayer.selfPlayerId}</p>
                </div>

                <Button onClick={handleBackToLobby} variant="gold" className="w-full py-4 text-sm tracking-[0.3em]">
                    RETOUR AU ROYAUME
                </Button>
            </div>
        </LobbyScene>
    );
}
