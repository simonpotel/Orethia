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
    S2C_ENTITY_DELETE: 0x9
} as const;

export type MessageType = typeof MessageType[keyof typeof MessageType];

export const MessageTypeNames = Object.fromEntries(
    Object.entries(MessageType).map(([k, v]) => [v, k])
);

export const EntityType = {
    HORSE: 1,
    TREE: 2,
    PINK_FLOWER_CORAIL: 3,
    BLUE_FLOWERS: 4,
    GRASS: 5
} as const;

export type EntityType = typeof EntityType[keyof typeof EntityType];

export interface Message {
    type: MessageType;
    size: number;
    data: ArrayBuffer | undefined;
}

export interface LobbyInfo {
    id: number;
    playerCount: number;
    maxPlayers: number;
}

export interface PacketLobbyJoined {
    lobbyId: number;
    success: boolean;
}

export interface EntityState {
    id: number;
    type: EntityType;
    x: number;
    y: number;
    z: number;
    rotY: number;
    scale: number;
    animId: number;
    modelPath: string;
}
