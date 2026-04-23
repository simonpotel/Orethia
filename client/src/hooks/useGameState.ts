import { useState, useEffect, useRef } from 'react';
import type { GameState } from '@/store/stateTypes';
import { game } from '@/store/gameStore';

// hook pour accéder à l'état du jeu (s'abonne aux mises à jour)
export function useGameState<T = GameState>(selector?: (state: GameState) => T): T {
    const selectorRef = useRef(selector);
    selectorRef.current = selector;

    const [selectedState, setSelectedState] = useState<T>(() =>
        selector ? selector(game.state) : (game.state as unknown as T)
    );

    useEffect(() => {
        return game.subscribe((newState) => {
            const activeSelector = selectorRef.current;
            const nextValue = activeSelector ? activeSelector(newState) : (newState as unknown as T);
            setSelectedState(prev => {
                // Si la nouvelle valeur est strictement égale (ex: primitive), on ne change pas l'état
                if (prev === nextValue) return prev;
                // Si c'est un tableau et qu'ils ont le même contenu, on évite le re-render
                if (Array.isArray(prev) && Array.isArray(nextValue) && prev.length === nextValue.length) {
                    let isSame = true;
                    for (let i = 0; i < prev.length; i++) {
                        if (prev[i] !== nextValue[i]) {
                            isSame = false;
                            break;
                        }
                    }
                    if (isSame) return prev;
                }
                return nextValue;
            });
        });
    }, []);

    return selectedState;
}
