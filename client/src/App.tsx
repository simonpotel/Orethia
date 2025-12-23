import { useState, useEffect } from 'react';
import { game } from './game/game';
import type { GameState } from './game/state.types';
import { renderGame } from './render/render';
import { NetworkDebugger } from './components/debug/NetworkDebugger';

export function App() {
    const [gameState, setGameState] = useState<GameState>(game.state);

    useEffect(() => {
        return game.subscribe(setGameState);
    }, []);

    return (
        <div>
            {renderGame(gameState)}
            <NetworkDebugger />
        </div>
    );
}
