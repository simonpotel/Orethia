import { useState, useEffect } from 'react';
import { game } from './game/game';
import type { GameState } from './game/state';
import { renderGame } from './render/render';

export function App() {
    const [gameState, setGameState] = useState<GameState>(game.state); // on init set state to game state
    // ce qui veut dire que le state est toujours synchro avec le game state 
    // donc react va re-render le component quand le state change (qui sera mis à jour via le websocket)

    // pas sûr de si c'est bien encore car si on utilise threejs 
    // react pourrait re-render tous le dom et donc le canvas aussi
    // mais on verra quand on aura le render

    useEffect(() => {
        const unsubscribe = game.subscribe((newState) => {
            setGameState(newState); // update react state
        });
        return unsubscribe;
    }, []);

    return (
        <div className="bg-gray-900 text-white min-h-screen flex flex-col items-center justify-center gap-4 p-4">
            <h1 className="text-3xl font-bold mb-8">Climatic : Seasons of War</h1>

            {renderGame(gameState)}

            <div className="fixed bottom-4 right-4 text-xs text-gray-600 font-mono">
                State: {gameState.status}
            </div>
        </div>
    );
}
