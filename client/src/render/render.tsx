import { game } from '../game/game';
import type { GameState } from '../game/state';
import { AppStatus } from '../game/state';
import { LoginView } from '../views/LoginView';
import { LobbyBrowserView } from '../views/LobbyBrowserView';
import { LoadingView } from '../views/LoadingView';
import { LobbyView } from '../views/LobbyView';

export function renderGame(state: GameState) {
    // en fonction du status dans la gamestate
    // on affiche une view spéciale 
    switch (state.status) {
        case AppStatus.DISCONNECTED:
            return (
                <LoginView
                    onConnect={(host, port) => game.connect(host, port)}
                />
            );

        case AppStatus.CONNECTED:
            return (
                <LobbyBrowserView
                    lobbies={state.multiplayer.lobbies}
                    onJoin={(id) => game.joinLobby(id)}
                    onDisconnect={() => game.disconnect()}
                />
            );

        case AppStatus.WAITING_JOINT:
            return <LoadingView message="Joining lobby..." />;

        case AppStatus.IN_LOBBY:
            if (state.multiplayer.lobbyId === null) return null;
            return (
                <LobbyView
                    lobbyId={state.multiplayer.lobbyId}
                    onLeave={() => game.disconnect()}
                />
            );

        default:
            return <div>Unknown State</div>;
    }
}
