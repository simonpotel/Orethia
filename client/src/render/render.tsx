import { EntityModel } from '../entities/EntityModel';
import type { EntityState } from '../network/client/message.types';
import { Html } from '@react-three/drei';
import { game } from '../game/game';
import type { GameState } from '../game/state.types';
import { AppStatus } from '../game/state.types';
import { LoginView } from '../views/LoginView';
import { LobbyBrowserView } from '../views/LobbyBrowserView';
import { LoadingView } from '../views/LoadingView';
import { LobbyView } from '../views/LobbyView';

export function EntitiesRenderer({ entities }: { entities: Map<number, EntityState> }) {
    return (
        <>
            {Array.from(entities.entries()).map(([id, entity]) => (
                <EntityModel key={id} entity={entity} />
            ))}
        </>
    );
}

export function Loader() {
    return <Html center><div className="text-white font-mono text-sm">LOADING...</div></Html>;
}


export function renderGame(state: GameState) {
    switch (state.status) {
        case AppStatus.DISCONNECTED:
            return (
                <LoginView
                    onConnect={(host, port) => game.client.connect(host, port)}
                />
            );

        case AppStatus.CONNECTED:
            return (
                <LobbyBrowserView
                    lobbies={state.multiplayer.lobbies}
                    onJoin={(id) => game.joinLobby(id)}
                    onDisconnect={() => game.client.disconnect()}
                />
            );

        case AppStatus.WAITING_JOINT:
            return <LoadingView message="Joining lobby..." />;

        case AppStatus.IN_LOBBY:
            if (state.multiplayer.lobbyId === null) return null;
            return (
                <LobbyView />
            );

        default:
            return <div>Unknown State</div>;
    }
}
