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
    S2C_BATCH: 0xA // batch de plusieurs packets du même type
} as const;

export type MessageType = typeof MessageType[keyof typeof MessageType];

export const MessageTypeNames = Object.fromEntries(
    Object.entries(MessageType).map(([k, v]) => [v, k])
);

export const EntityType = {
    House: 1,
    Whale: 2,
    CampFire: 3,
    Ship: 4,
    Island: 5,
    Shark: 6,
    Dock: 7,
    Bridge: 8,
    Horse: 9,
    PinkFlowerCorail: 10
} as const;

export type EntityType = typeof EntityType[keyof typeof EntityType];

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
}

export interface EntityState {
    id: number;
    type: EntityType;
    x: number;
    y: number;
    z: number;
    rotX: number;
    rotY: number;
    rotZ: number;
    scale: number;
    animId: number;
    modelPath: string;
}

export const AVAILABLE_MODELS = [
    "Anchor.glb", "Anglerfish.glb", "BlueFlowers.glb", "Boat.glb", "Bridge.glb",
    "Butterfly Fish.glb", "Camp fire.glb", "Campfire.glb", "Crayfish.glb",
    "Dock.glb", "Fish.glb", "Flower Group.glb", "Grass.glb", "Horse.glb",
    "House.glb", "Iceberg.glb", "Island.glb", "Ladybug.glb", "Lionfish.glb",
    "PinkFlowerCorail.glb", "Rock.glb", "Shack.glb", "Shark.glb", "Ship.glb",
    "Tree.glb", "Trout.glb", "Whale.glb", "Wooden Sign.glb"
] as const;

