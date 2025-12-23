import type { LobbyInfo, EntityState } from '../network/client/message.types';

// énumération des états de l'application
// c'est à dire de la connexion au serveur et de la présence dans un lobby
// DISCONNECTED: pas de connexion au serveur
// CONNECTED: connexion au serveur
// WAITING_JOINT: en attente de rejoindre un lobby
// IN_LOBBY: dans un lobby
export const AppStatus = { DISCONNECTED: 0x0, CONNECTED: 0x1, WAITING_JOINT: 0x2, IN_LOBBY: 0x3 } as const;
export type AppStatus = typeof AppStatus[keyof typeof AppStatus];

// interface pour l'état du multiplayer
export interface MultiplayerState {
    lobbyId: number | null;
    lobbies: LobbyInfo[];
}

// interface pour l'état du jeu (mis à jour par le serveur via les messages réseau)
// centrale et doit gérer tous les états du jeu
export interface GameState {
    status: AppStatus;
    multiplayer: MultiplayerState;
    entities: Map<number, EntityState>;
}

// état initial du jeu (pas de connexion au serveur, pas de lobby, pas d'entités, ..)
export const initialGameState: GameState = {
    status: AppStatus.DISCONNECTED,
    multiplayer: {
        lobbyId: null,
        lobbies: []
    },
    entities: new Map()
};
