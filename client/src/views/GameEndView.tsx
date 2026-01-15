import { useGameState } from '@/hooks/useGameState';
import { game } from '@/store/gameStore';
import { AppStatus } from '@/store/stateTypes';
import { Button } from '@/components/ui/Button';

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
        <div className="w-screen h-screen bg-black flex flex-col items-center justify-center text-white p-4">
            <h1 className="text-4xl font-bold mb-4">
                {isWinner ? "VICTORY" : "DEFEAT"}
            </h1>

            <div className="text-xl mb-8 flex flex-col items-center gap-2">
                <p>Winner: Player {gameState.winnerId}</p>
                <p className="text-gray-500 text-sm">You are Player {gameState.multiplayer.selfPlayerId}</p>
            </div>

            <Button onClick={handleBackToLobby} variant="primary">
                Back to Lobby
            </Button>
        </div>
    );
}
