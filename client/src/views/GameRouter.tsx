import { AppStatus } from '@/store/stateTypes';
import type { GameState } from '@/store/stateTypes';
import { game } from '@/store/gameStore';
import { LoginView } from '@/views/LoginView';
import { LobbyBrowserView } from '@/views/LobbyBrowserView';
import { LoadingView } from '@/views/LoadingView';
import { LobbyView } from '@/views/LobbyView';
import { EditorView } from '@/views/EditorView';

interface GameRouterProps {
    state: GameState;
}

// composant qui gère l'affichage des différentes vues en fonction de l'état du jeu
export function GameRouter({ state }: GameRouterProps) {
    switch (state.status) {
        case AppStatus.DISCONNECTED:
            return (
                <LoginView
                    onConnect={(host, port, secure) => game.worker.postMessage({ type: 'CONNECT', host, port, secure })}
                />
            );

        case AppStatus.CONNECTED:
            return (
                <LobbyBrowserView
                    lobbies={state.multiplayer.lobbies}
                    onJoin={(id) => game.joinLobby(id)}
                    onDisconnect={() => game.worker.postMessage({ type: 'DISCONNECT' })}
                    onEnterEditor={() => game.updateState(s => { s.status = AppStatus.EDITOR; s.entities = new Map(); })}
                />
            );

        case AppStatus.WAITING_JOINT:
            return <LoadingView message="Joining lobby..." />;

        case AppStatus.IN_LOBBY:
            if (state.multiplayer.lobbyId === null) return null;
            return (
                <LobbyView />
            );

        case AppStatus.EDITOR:
            return <EditorView />;

        default:
            return <div>Unknown State</div>;
    }
}
