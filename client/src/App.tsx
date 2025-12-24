import { GameRouter } from '@/views/GameRouter';
import { useGameState } from '@/hooks/useGameState';
import { Debug } from '@/components/debug/Debug';

export function App() {
    const gameState = useGameState();

    return (
        <div>
            <GameRouter state={gameState} />
            <Debug />
        </div>
    );
}
