import type { EntityState, ChatMessageData, PacketVRPlayerUpdate, TroopState, PacketEffectCreate, PacketMapTile, LobbyPlayerInfo, PacketSkillEntry } from '@/network/client/messageTypes';


// énumération des états de l'application
// c'est à dire de la connexion au serveur et de la présence dans un lobby
// DISCONNECTED: pas de connexion au serveur
// CONNECTED: connexion au serveur
// WAITING_JOINT: en attente de rejoindre un lobby
// IN_LOBBY: dans un lobby
// EDITOR: mode éditeur
export const AppStatus = { DISCONNECTED: 0x0, CONNECTED: 0x1, WAITING_JOINT: 0x2, IN_LOBBY: 0x3, EDITOR: 0x4, GAME_END: 0x5, PLAYING: 0x6 } as const;
export type AppStatus = typeof AppStatus[keyof typeof AppStatus];
export type MatchType = 'ranked' | 'unranked';

// interface pour l'état du multiplayer
export interface MultiplayerState {
    lobbyId: number | null;
    lobbyCode: string | null;
    matchType: MatchType | null;
    players: LobbyPlayerInfo[];
    selfPlayerId: number | null;
    maxPlayers: number;
    inactiveLobbies: Set<number>; // lobbies known to be started or deleted
    lobbyJoinError: string | null;
    // true = lobby privé (créé/joint via l'onglet Lobby + code) → écran "Your Room is Ready"
    // false = lobby normal (PLAY/browser) → vue 3D avec auto-start serveur à 2 joueurs
    isCustomLobby: boolean;
}

// interface pour l'état de l'éditeur
export interface EditorState {
    selectedEntityId: number | null;
}

export interface EffectState extends PacketEffectCreate {
    id: number;
    startTime: number;
}

export interface CampState {
    x: number;
    y: number;
    z: number;
    troopIds: number[];
    otherIds: number[];
    ownerId: number;
    captureProgress: number;
    capturingPlayerId: number;
    campType: number;
    recruitmentCooldownRemaining: number;
    recruitmentCooldownTotal: number;
    troopPriceMultiplier: number;
}

export interface PendingShipLaunch {
    fromPortId: number;
    boatType: number;
    troopIds: number[];
}

export interface PendingShipAttack {
    shipId: number;
}

export interface PendingTroopSend {
    fromCampId: number;
    toCampId: number | null;
    x?: number;
    z?: number;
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
    camps: Map<number, CampState>;
    // regions territoriales (un camp appartient à exactement une region).
    // sert au rendu (couleur), au panneau d'info, et au highlight de contrôle total.
    regions: Map<number, { campIds: number[]; colorR: number; colorG: number; colorB: number; centerX: number; centerZ: number; controllingPlayerId: number }>;
    gameStarted: boolean;
    showStartMessage: boolean;
    showWorldLoading: boolean;
    captureStatusMessage: string | null;
    captureStatusProgress: number;
    winnerId: number | null;
    gameEndReason: number | null;
    eliminatedPlayers: Set<number>;
    lobbyCountdown: number | null;
    isRaining?: boolean;
    isSnowing?: boolean;
    weather: {
        current: number;
    };
    timeOfDay: number;
    players: Map<number, { gold: number }>;
    vrPlayers: Map<number, PacketVRPlayerUpdate>;
    effects: Map<number, EffectState>;
    selectedCampId: number | null;
    selectedTroopIds: Set<number>;
    troopGroups: Record<number, number[]>;
    selectedGroundPoint: { x: number, z: number } | null;
    pendingShipLaunch: PendingShipLaunch | null;
    pendingShipAttack: PendingShipAttack | null;
    pendingTroopSend: PendingTroopSend | null;
    pendingTroopSendReverse: { toCampId: number, x?: number, z?: number } | null;
    map: {
        seed: number;
        radius: number;
        islandCount: number;
        tiles: PacketMapTile[];
    };
    mapLoad: {
        totalTiles: number;       // 0 = inconnu, sinon nb attendu (depuis S2C_MAP_CONFIG)
        awaitingServerStart: boolean;
        localReadySent: boolean;
        troopModelsReady: boolean; // true quand tous les modèles de troupes sont préchargés
    };
    arMode: boolean;
    debugExpanded: boolean;
    gameConfig: {
        troopPrices: number[];
        goldPerCamp: number;
        incomeInterval: number;
    };
    nextIncomeIn: number; // secondes restantes avant le prochain revenu (0 = inconnu)
    skillCooldowns: Map<number, { remaining: number; total: number; }>;
    skills: PacketSkillEntry[];
    options: ClientOptions;
}

export type ColorBlindMode = 'none' | 'deuteranopia' | 'protanopia' | 'tritanopia' | 'achromatopsia';

export interface ClientOptions {
    musicVolume: number;
    sfxVolume: number;
    colorBlindMode: ColorBlindMode;
    colorBlindIntensity: number;
    shadowsEnabled: boolean;
    // Debug/Performance dichotomy (only visible in DEV)
    lightningEnabled: boolean;
    waterEnabled: boolean;
    terrainEnabled: boolean;
    entitiesEnabled: boolean;
    markersEnabled: boolean;
    // Minimap
    minimapEnabled: boolean;
    minimapSize: number;          // diamètre en px
    minimapZoom: number;          // % - 100 = défaut, plus haut = vue plus large
    minimapOpacity: number;       // %
    minimapRotate: boolean;       // suit l'orientation caméra
    minimapShowTerrain: boolean;
    minimapShowRegions: boolean;
    minimapShowCamps: boolean;
    minimapShowTroops: boolean;
    minimapShowTroopIcons: boolean; // false = simple point, true = icône de troupe
    minimapShowPlayerArrow: boolean;
}

// état initial du jeu (pas de connexion au serveur, pas de lobby, pas d'entités, ..)
export const initialGameState: GameState = {
    status: AppStatus.DISCONNECTED,
    multiplayer: {
        lobbyId: null,
        lobbyCode: null,
        matchType: null,
        players: [],
        selfPlayerId: null,
        maxPlayers: 0,
        inactiveLobbies: new Set(),
        lobbyJoinError: null,
        isCustomLobby: false
    },
    entities: new Map(),
    troops: new Map(),
    editor: {
        selectedEntityId: null
    },
    chat: [],
    camps: new Map(),
    regions: new Map(),
    gameStarted: false,
    showStartMessage: false,
    showWorldLoading: false,
    captureStatusMessage: null,
    captureStatusProgress: 0,
    winnerId: null,
    gameEndReason: null,
    eliminatedPlayers: new Set<number>(),
    lobbyCountdown: null,
    isRaining: false,
    isSnowing: false,
    weather: {
        current: 0
    },
    timeOfDay: 0.75,
    players: new Map(),
    vrPlayers: new Map(),
    effects: new Map(),
    selectedCampId: null,
    selectedTroopIds: new Set<number>(),
    troopGroups: {},
    selectedGroundPoint: null,
    pendingShipLaunch: null,
    pendingShipAttack: null,
    pendingTroopSend: null,
    pendingTroopSendReverse: null,
    map: {
        seed: 1,
        radius: 35,
        islandCount: 0,
        tiles: []
    },
    mapLoad: {
        totalTiles: 0,
        awaitingServerStart: false,
        localReadySent: false,
        troopModelsReady: false,
    },
    arMode: false,
    debugExpanded: false,
    gameConfig: {
        troopPrices: [],
        goldPerCamp: 0,
        incomeInterval: 0,
    },
    nextIncomeIn: 0,
    skillCooldowns: new Map(),
    skills: [],
    options: {
        musicVolume: 50,
        sfxVolume: 50,
        colorBlindMode: 'none',
        colorBlindIntensity: 100,
        shadowsEnabled: true,
        lightningEnabled: true,
        waterEnabled: true,
        terrainEnabled: true,
        entitiesEnabled: true,
        markersEnabled: true,
        minimapEnabled: true,
        minimapSize: 180,
        minimapZoom: 100,
        minimapOpacity: 100,
        minimapRotate: true,
        minimapShowTerrain: true,
        minimapShowRegions: true,
        minimapShowCamps: true,
        minimapShowTroops: true,
        minimapShowTroopIcons: true,
        minimapShowPlayerArrow: true,
    }
};
