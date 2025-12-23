import type { EntityState } from '../network/client/message.types';
import { EntityType } from '../network/client/message.types';

import { HorseModel } from '../entities/models/HorseModel';
import { TreeModel } from '../entities/models/TreeModel';
import { PinkFlowerCorailModel } from '../entities/models/PinkFlowerCorailModel';
import { BlueFlowersModel } from '../entities/models/BlueFlowersModel';
import { GrassModel } from '../entities/models/GrassModel';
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
            {Array.from(entities.entries()).map(([id, entity]) => {
                const position: [number, number, number] = [entity.x, entity.y, entity.z];
                const rotation: [number, number, number] = [0, entity.rotY, 0];

                switch (entity.type) {
                    case EntityType.HORSE:
                        return <HorseModel key={id} position={position} rotation={rotation} animId={entity.animId} />;
                    case EntityType.TREE:
                        return <TreeModel key={id} position={position} rotation={rotation} animId={entity.animId} />;
                    case EntityType.PINK_FLOWER_CORAIL:
                        return <PinkFlowerCorailModel key={id} position={position} rotation={rotation} animId={entity.animId} />;
                    case EntityType.BLUE_FLOWERS:
                        return <BlueFlowersModel key={id} position={position} rotation={rotation} animId={entity.animId} />;
                    case EntityType.GRASS:
                        return <GrassModel key={id} position={position} rotation={rotation} animId={entity.animId} />;
                    default:
                        console.warn('Unknown entity type:', entity.type);
                        return null;
                }
            })}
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
