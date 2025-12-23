import { useState, useEffect } from 'react';
import { game } from '@/store/gameStore';
import type { GameState } from '@/store/stateTypes';

// hook pour s'abonner au state global du jeu
export function useGameState() {
    const [state, setState] = useState<GameState>(game.state);
    // on s'abonne aux changements via le système de souscription du game
    useEffect(() => game.subscribe(setState), []);
    return state;
}
