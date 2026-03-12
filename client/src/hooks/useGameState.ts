import { useState, useEffect } from 'react';
import type { GameState } from '@/store/stateTypes';
import { game } from '@/store/gameStore';

// hook pour accéder à l'état du jeu (s'abonne aux mises à jour)
export function useGameState<T = GameState>(selector?: (state: GameState) => T): T {
    const [selectedState, setSelectedState] = useState<T>(() =>
        selector ? selector(game.state) : (game.state as unknown as T)
    );

    useEffect(() => {
        return game.subscribe((newState) => {
            const nextValue = selector ? selector(newState) : (newState as unknown as T);
            setSelectedState(nextValue);
        });
    }, [selector]);

    return selectedState;
}
