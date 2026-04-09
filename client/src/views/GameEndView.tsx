import { useGameState } from '@/hooks/useGameState';
import { game } from '@/store/gameStore';
import { Button } from '@/components/ui/Button';

const REASON_LABELS: Record<number, string> = {
    0: 'Conquest',
    1: 'Forfeit',
    2: 'Last Standing'
};

export function GameEndView() {
    const gameState = useGameState();
    const isWinner = gameState.winnerId === gameState.multiplayer.selfPlayerId;
    const reasonLabel = REASON_LABELS[gameState.gameEndReason ?? -1] ?? 'Unknown';

    const handleBackToLobby = () => {
        game.returnToLobby();
    };

    return (
        <div className="w-screen h-screen bg-black flex flex-col items-center justify-center text-white p-4">
            <h1 className="text-4xl font-bold mb-4">
                {isWinner ? "VICTORY" : "DEFEAT"}
            </h1>

            <div className="text-xl mb-2 flex flex-col items-center gap-2">
                <p>Winner: Player {gameState.winnerId}</p>
                <p className="text-gray-400 text-base">{reasonLabel}</p>
                <p className="text-gray-500 text-sm">You are Player {gameState.multiplayer.selfPlayerId}</p>
            </div>

            <div className="mt-6">
                <Button onClick={handleBackToLobby} variant="primary">
                    Back to Lobby
                </Button>
            </div>
        </div>
    );
}
