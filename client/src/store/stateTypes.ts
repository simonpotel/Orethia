import type { LobbyInfo, EntityState, ChatMessageData, PacketVRPlayerUpdate, TroopState } from '@/network/client/messageTypes';


// énumération des états de l'application
// c'est à dire de la connexion au serveur et de la présence dans un lobby
// DISCONNECTED: pas de connexion au serveur
// CONNECTED: connexion au serveur
// WAITING_JOINT: en attente de rejoindre un lobby
// IN_LOBBY: dans un lobby
// EDITOR: mode éditeur
export const AppStatus = { DISCONNECTED: 0x0, CONNECTED: 0x1, WAITING_JOINT: 0x2, IN_LOBBY: 0x3, EDITOR: 0x4, GAME_END: 0x5 } as const;
export type AppStatus = typeof AppStatus[keyof typeof AppStatus];

// interface pour l'état du multiplayer
export interface MultiplayerState {
    lobbyId: number | null;
    lobbies: LobbyInfo[];
    selfPlayerId: number | null;
}

// interface pour l'état de l'éditeur
export interface EditorState {
    selectedEntityId: number | null;
}

// interface pour les ressources du joueur
export interface ResourceState {
    gold: number;
    wood: number;
    population: number;
    power: number;
    // taux de production par seconde
    rates: {
        gold: number;
        wood: number;
        population: number;
        power: number;
    }
}

// interface pour l'état du jeu (mis à jour par le serveur via les messages réseau)
// centrale et doit gérer tous les états du jeu
export interface GameState {
    status: AppStatus;
    multiplayer: MultiplayerState;
    entities: Map<number, EntityState>;
    troops: Map<number, TroopState>;
    editor: EditorState;
    chat: ChatMessageData[];
    camps: Map<number, { x: number; y: number; z: number; troopIds: number[]; otherIds: number[]; ownerId: number }>;
    gameStarted: boolean;
    showStartMessage: boolean;
    winnerId: number | null;
    isRaining?: boolean;
    isSnowing?: boolean;
    weather: {
        current: number;
    }
    players: Map<number, { gold: number }>;
    vrPlayers: Map<number, PacketVRPlayerUpdate>;
    selectedCampId: number | null;
    options: ClientOptions;
}

export interface ClientOptions {
    epilepticMode: boolean;
    musicVolume: number;
    sfxVolume: number;
    camps: Map<number, { adventurerIds: number[]; otherIds: number[] }>;
    resources: ResourceState;
}

// état initial du jeu (pas de connexion au serveur, pas de lobby, pas d'entités, ..)
export const initialGameState: GameState = {
    status: AppStatus.DISCONNECTED,
    multiplayer: {
        lobbyId: null,
        lobbies: [],
        selfPlayerId: null
    },
    entities: new Map(),
    troops: new Map(),
    editor: {
        selectedEntityId: null
    },
    chat: [],
    camps: new Map(),
    gameStarted: false,
    showStartMessage: false,
    winnerId: null,
    isRaining: false,
    isSnowing: false,
    weather: {
        current: 0
    },
    players: new Map(),
    vrPlayers: new Map(),
    selectedCampId: null,
    options: {
        epilepticMode: false,
        musicVolume: 50,
        sfxVolume: 50
    },
    resources: {
        gold: 1250,
        wood: 450,
        population: 12,
        power: 85,
        rates: {
            gold: 5,
            wood: 2,
            population: 0,
            power: 1
        }
    }
};

