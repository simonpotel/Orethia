import { GameRouter } from '@/views/GameRouter';
import { useGameState } from '@/hooks/useGameState';
export function App() {
    const gameState = useGameState();

    return (
        <div>
            <GameRouter state={gameState} />
        </div>
    );
}
