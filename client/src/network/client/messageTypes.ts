// les messages peuvent être envoyés par le client au serveur et vice versa
// on utilise un enum pour les types de messages (commun entre server/includes/net/Message.hpp et client/src/network/client/message.types.ts)
// chaque message est composé d'un header et des données (data)
// le header est utilisé pour déterminer le type de message et la taille des données
// les données sont les données du message (payload)

export const MessageType = {
    PING: 0x1,
    PONG: 0x2,
    JOIN_LOBBY: 0x3,
    S2C_LOBBY_LIST: 0x4,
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
    C2S_CAMP_INTERACT: 0x16
} as const;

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

export interface PacketLobbyJoined {
    lobbyId: number;
    success: boolean;
    playerId: number;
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
    adventurerCount: number;
    otherCount: number;
    adventurerIds: number[];
    otherIds: number[];
    ownerId: number;
}

export interface PacketWeatherChange {
    weatherId: number;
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
}
