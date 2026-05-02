import { useState, useEffect, useRef } from 'react';
import type { GameState } from '@/store/stateTypes';
import { game } from '@/store/gameStore';

function areArraysEqual(prev: unknown[], next: unknown[]) {
    if (prev.length !== next.length) return false;
    for (let i = 0; i < prev.length; i++) {
        if (prev[i] !== next[i]) return false;
    }
    return true;
}

function areMapsEqual(prev: Map<unknown, unknown>, next: Map<unknown, unknown>) {
    if (prev.size !== next.size) return false;
    for (const [key, value] of prev) {
        if (!next.has(key) || next.get(key) !== value) return false;
    }
    return true;
}

function areSetsEqual(prev: Set<unknown>, next: Set<unknown>) {
    if (prev.size !== next.size) return false;
    for (const value of prev) {
        if (!next.has(value)) return false;
    }
    return true;
}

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
                // si la nouvelle valeur est strictement égale, on ne rerender pas.
                if (prev === nextValue) return prev;
                // le store recrée souvent des structures immuables même sans changement utile.
                // on garde donc l'ancienne référence si le contenu est identique.
                if (Array.isArray(prev) && Array.isArray(nextValue) && areArraysEqual(prev, nextValue)) {
                    return prev;
                }
                if (prev instanceof Map && nextValue instanceof Map && areMapsEqual(prev, nextValue)) {
                    return prev;
                }
                if (prev instanceof Set && nextValue instanceof Set && areSetsEqual(prev, nextValue)) {
                    return prev;
                }
                return nextValue;
            });
        });
    }, []);

    return selectedState;
}
