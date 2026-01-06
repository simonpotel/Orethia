import { GameRouter } from '@/views/GameRouter';
import { useGameState } from '@/hooks/useGameState';
import { Debug } from '@/components/debug/Debug';
import { useAuth } from '@/hooks/useAuth';
import { LoginScreen } from '@/components/auth/LoginScreen';

export function App() {
    const gameState = useGameState();
    const {
        isAuthenticated,
        attemptsLeft,
        isLocked,
        lockTimeRemaining,
        authenticate
    } = useAuth();

    if (!isAuthenticated) {
        return (
            <LoginScreen
                onAuthenticate={authenticate}
                attemptsLeft={attemptsLeft}
                isLocked={isLocked}
                lockTimeRemaining={lockTimeRemaining}
            />
        );
    }

    return (
        <div>
            <GameRouter state={gameState} />
            <Debug />
        </div>
    );
}
