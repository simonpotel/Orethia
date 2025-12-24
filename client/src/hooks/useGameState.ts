import { useState, useEffect } from 'react';
import type { GameState } from '@/store/stateTypes';
import { game } from '@/store/gameStore';

// hook pour accéder à l'état du jeu (s'abonne aux mises à jour)
export function useGameState() {
    const [state, setState] = useState<GameState>(game.state);

    useEffect(() => {
        return game.subscribe(setState);
    }, []);

    return state;
}
