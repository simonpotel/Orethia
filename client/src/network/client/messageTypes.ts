// les messages peuvent être envoyés par le client au serveur et vice versa
// on utilise un enum pour les types de messages (commun entre game_server/includes/net/Message.hpp et client/src/network/client/message.types.ts)
// chaque message est composé d'un header et des données (data)
// le header est utilisé pour déterminer le type de message et la taille des données
// les données sont les données du message (payload)

export const MessageType = {
    PING: 0x1,
    PONG: 0x2,
    JOIN_LOBBY: 0x3,
    S2C_LOBBY_JOINED: 0x5,
    S2C_ENTITY_CREATE: 0x7,
    S2C_ENTITY_UPDATE: 0x8,
    S2C_ENTITY_DELETE: 0x9,
    S2C_BATCH: 0xA,
    S2C_ENTITY_MOVE: 0xB,
    C2S_CHAT_SEND: 0xC,
    S2C_CHAT_LIST: 0xD,
    S2C_CHAT_NEW: 0xE,
    S2C_CAMP_ENTITIES: 0xF,
    S2C_GAME_START: 0x10,
    S2C_GAME_END: 0x11,
    S2C_WEATHER_CHANGE: 0x12,
    S2C_PLAYER_GOLD_UPDATE: 0x13,
    C2S_VR_POSITION: 0x14,
    S2C_VR_PLAYER_UPDATE: 0x15,
    C2S_CAMP_INTERACT: 0x16,
    S2C_TROOP_CREATE: 0x17,
    S2C_TROOP_UPDATE: 0x18,
    S2C_TROOP_DELETE: 0x19,
    S2C_TROOP_STAT_UPDATE: 0x1B,
    S2C_EFFECT_CREATE: 0x1C,
    C2S_CAMP_SEND_TROOPS: 0x1D,
    S2C_TIME_UPDATE: 0x1E,
    S2C_START_LOAD: 0x1F,
    S2C_START_END: 0x20,
    C2S_AUTHENTICATE: 0x21,
    S2C_AUTH_RESULT: 0x22,
    S2C_MAP_CONFIG: 0x23,
    S2C_MAP_TILE: 0x24,
    S2C_LOBBY_COUNTDOWN: 0x25,
    S2C_GAME_CONFIG: 0x26,
    C2S_LOBBY_CREATE: 0x27,
    C2S_LOBBY_JOIN_CODE: 0x28,
    S2C_LOBBY_CODE: 0x29,
    S2C_LOBBY_PLAYERS: 0x2A,
    C2S_LOBBY_START: 0x2B,
    C2S_LOBBY_LEAVE: 0x2C,
    C2S_LOBBY_CHECK: 0x2D,
    S2C_LOBBY_STATUS: 0x2E,
    // territoires : description statique des regions + notifications de contrôle
    S2C_REGION_LIST: 0x2F,
    S2C_REGION_CONTROL: 0x30,
    C2S_SHIP_ORDER: 0x31,
    C2S_TROOP_MOVE_TO: 0x32,
    S2C_PLAYER_ELIMINATED: 0x33,
    S2C_TROOP_MODELS: 0x34,
    S2C_INCOME_TIMER: 0x35,
    // sync de démarrage : serveur annonce PREPARE, client répond LOADED quand prêt
    S2C_GAME_PREPARE: 0x36,
    C2S_GAME_LOADED: 0x37,
    C2S_USE_SKILL: 0x38,
    S2C_SKILL_COOLDOWN_UPDATE: 0x39,
    S2C_SKILL_LIST: 0x3A
} as const;

export const AIDifficulty = {
    DRENGR: 0,
    HERSIR: 1,
    JARL: 2,
} as const;

export const CUSTOM_BIOME_MAX_COUNT = 16;
export const CUSTOM_ISLAND_COUNT_DISABLED = -1;
export const CUSTOM_ISLAND_MAX_COUNT = 6;

export interface PacketAuthenticate {
    token: string;
}

export interface PacketAuthResult {
    success: boolean;
    userId: number;
}

export const EffectType = {
    HEAL: 0x1,
    MAGIC: 0x2,
    POISON: 0x3,
    SHIELD: 0x4,
    CROSSBOW_BOLT: 0x5,
    MELEE_HIT: 0x6,
    ARROW: 0x7,
    EXPLOSION: 0x8,
    MAGIC_HIT: 0x9
} as const;

export type EffectType = typeof EffectType[keyof typeof EffectType];
export type AIDifficulty = typeof AIDifficulty[keyof typeof AIDifficulty];

export type MessageType = typeof MessageType[keyof typeof MessageType];

export const MessageTypeNames = Object.fromEntries(
    Object.entries(MessageType).map(([k, v]) => [v, k])
);

export interface Message {
    type: MessageType;
    size: number;
    data: ArrayBuffer | undefined;
}

// structure d'un batch décodé
export interface BatchPacket {
    packetType: MessageType;
    count: number;
    packetSize: number;
    packets: ArrayBuffer[]; // les packets individuels extraits
}

export interface LobbyInfo {
    id: number;
    playerCount: number;
    maxPlayers: number;
}

export interface LobbyPlayerInfo {
    id: number;
    pseudo: string;
    avatar?: string;
    isAI: boolean;
}

export interface PacketLobbyJoined {
    lobbyId: number;
    success: boolean;
    playerId: number;
    maxPlayers: number;
    reason: number; // 0=ok, 1=full, 2=started, 3=not_found
}

export interface EntityState {
    id: number;
    x: number;
    y: number;
    z: number;
    rotX: number;
    rotY: number;
    rotZ: number;
    scale: number;
    animId: number;
    destX: number;
    destY: number;
    destZ: number;
    velX: number;
    velY: number;
    velZ: number;
    finalAnimId: number;
    modelPath: string;
    collision: boolean;
    bbHalfX: number;
    bbHalfY: number;
    bbHalfZ: number;
}

export interface PacketEntityMove {
    id: number;
    x: number;
    y: number;
    z: number;
    destX: number;
    destY: number;
    destZ: number;
    velX: number;
    velY: number;
    velZ: number;
    rotX: number;
    rotY: number;
    rotZ: number;
    moveAnimId: number;
    finalAnimId: number;
}

export interface ChatMessageData {
    sender: string;
    message: string;
}

export interface PacketChatList {
    count: number;
    messages: ChatMessageData[];
}

export interface PacketChatNew {
    message: ChatMessageData;
}

export interface PacketCampEntities {
    campId: number;
    x: number;
    y: number;
    z: number;
    troopCount: number;
    otherCount: number;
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

export const CampType = {
    BASIC: 0,
    PORT: 1
} as const;

export type CampType = typeof CampType[keyof typeof CampType];

export interface PacketWeatherChange {
    weatherId: number;
}

export interface PacketTimeUpdate {
    timeOfDay: number;
}

export interface PacketMapConfig {
    seed: number;
    radius: number;
    islandCount: number;
    tileCount: number;
}

export interface PacketTroopModelEntry {
    troopType: number;
    modelPath: string;
}

export interface PacketTroopModels {
    entries: PacketTroopModelEntry[];
}

export interface PacketMapTile {
    q: number;
    r: number;
    rotation: number;
    level: number;
    biome: number;
    mesh: string;
}

export interface PacketPlayerGoldUpdate {
    playerId: number;
    gold: number;
}

export interface PacketVRPosition {
    x: number;
    y: number;
    z: number;
    rotX: number;
    rotY: number;
    rotZ: number;
    isActive: boolean;
}

export interface PacketVRPlayerUpdate {
    playerId: number;
    x: number;
    y: number;
    z: number;
    rotX: number;
    rotY: number;
    rotZ: number;
    isActive: boolean;
}

export interface PacketCampInteract {
    campId: number;
    actionType: number;
    troopType: number;
}

export interface PacketUseSkill {
    skillId: number;
    troopCount: number;
    troopIds: number[];
}

export interface PacketCampSendTroops {
    fromCampId: number;
    toCampId: number;
    mode: number; // 0 = all troops
    count: number;
    troopCount?: number;
    troopIds?: number[];
}

// types de troupes (synchro avec server TroopType enum)
export const TroopType = {
    VIKING: 0,
    SUPPORT: 1,
    HEALER: 2,
    ARCHER: 3,
    TANK: 4,
    ANTI_ARMOR: 5,
    MORTER: 6
} as const;

export type TroopType = typeof TroopType[keyof typeof TroopType];

// liste ordonnée de tous les types de troupes
export const TROOP_TYPES = [
    TroopType.VIKING,
    TroopType.SUPPORT,
    TroopType.HEALER,
    TroopType.ARCHER,
    TroopType.TANK,
    TroopType.ANTI_ARMOR,
    TroopType.MORTER
] as const;

// noms et couleurs des types de troupes
export const TROOP_INFO: Record<number, { name: string; color: string }> = {
    [TroopType.VIKING]: { name: 'Viking', color: '#3b82f6' },
    [TroopType.SUPPORT]: { name: 'Support', color: '#a855f7' },
    [TroopType.HEALER]: { name: 'Healer', color: '#22c55e' },
    [TroopType.ARCHER]: { name: 'Archer', color: '#f59e0b' },
    [TroopType.TANK]: { name: 'Tank', color: '#f5650bff' },
    [TroopType.ANTI_ARMOR]: { name: 'Anti-Armor', color: '#f50ba3ff' },
    [TroopType.MORTER]: { name: 'Morter', color: '#84cc16' }
};

export const BoatType = {
    DESTROYER: 0,
    FRIGATE: 1,
    TRANSPORT: 2
} as const;

export type BoatType = typeof BoatType[keyof typeof BoatType];

export const BOAT_TYPES = [
    BoatType.DESTROYER,
    BoatType.FRIGATE,
    BoatType.TRANSPORT
] as const;

export const BOAT_INFO: Record<number, { name: string; model: string; color: string }> = {
    [BoatType.DESTROYER]: { name: 'Destroyer', model: 'destroyer_boat.glb', color: '#60a5fa' },
    [BoatType.FRIGATE]: { name: 'Frigate', model: 'frigates_boat.glb', color: '#38bdf8' },
    [BoatType.TRANSPORT]: { name: 'Transport', model: 'transports_boat.glb', color: '#34d399' }
};

// état d'une troupe (stats de combat + rattachement camp)
export interface TroopState {
    id: number;
    troopType: number;
    campId: number;
    price: number;
    hp: number;
    maxHp: number;
    damage: number;
    hitSpeed: number;
    buildTime: number;
    walkSpeed: number;
    range: number;
    ownerId: number;
}

export interface PacketEffectCreate {
    effectId: number;   // 0x1 = heal
    entityId: number;   // entité cible
    x: number;
    y: number;
    z: number;
    duration: number;
}

export interface PacketGameConfig {
    troopPrices: number[];
    goldPerCamp: number;
    incomeInterval: number;
}

export interface PacketIncomeTimer {
    timeUntilNextIncome: number;
}

// description statique d'une region (envoyée 1x par region au join)
export interface PacketRegion {
    regionId: number;
    campCount: number;
    campIds: number[];
    colorR: number;
    colorG: number;
    colorB: number;
    centerX: number;
    centerZ: number;
    controllingPlayerId: number;
}

// notification : la region a changé de joueur en contrôle total (0 = plus aucun)
export interface PacketRegionControl {
    regionId: number;
    controllingPlayerId: number;
}

export interface PacketLobbyCheck {
    lobbyId: number;
}

export interface PacketLobbyStatus {
    lobbyId: number;
    exists: boolean;
    started: boolean;
}

export interface PacketShipOrder {
    shipId: number;
    targetCampId: number; // -1 = cancel
    targetX: number;
    targetZ: number;
}

export interface PacketSkillCooldownUpdate {
    skillId: number;
    remaining: number;
    total: number;
}

export interface PacketSkillEntry {
    id: number;
    troopType: number;
    cooldown: number;
    name: string;
    icon: string;
    color: string;
    description: string;
}

export interface PacketSkillList {
    count: number;
    skills: PacketSkillEntry[];
}
