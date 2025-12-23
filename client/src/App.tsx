import { useState, useEffect } from 'react';
import { game } from './game/game';
import type { GameState } from './game/state.types';
import { renderGame } from './render/render';
import { Debug } from './components/debug/Debug';

export function App() {
    const [gameState, setGameState] = useState<GameState>(game.state);

    useEffect(() => {
        return game.subscribe(setGameState);
    }, []);

    return (
        <div>
            {renderGame(gameState)}
            <Debug />
        </div>
    );
}
