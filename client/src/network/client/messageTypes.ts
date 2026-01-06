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
    S2C_BATCH: 0xA, // batch de plusieurs packets du même type
    S2C_ENTITY_MOVE: 0xB,
    C2S_CHAT_SEND: 0xC,
    S2C_CHAT_LIST: 0xD,
    S2C_CHAT_NEW: 0xE
} as const;

export type MessageType = typeof MessageType[keyof typeof MessageType];

export const MessageTypeNames = Object.fromEntries(
    Object.entries(MessageType).map(([k, v]) => [v, k])
);

export const EntityType = {
    Anchor: 1,
    Anglerfish: 2,
    BlueFlowers: 3,
    Boat: 4,
    Bridge: 5,
    ButterflyFish: 6,
    CampFire_Space: 7, // "Camp fire.glb"
    Campfire: 8,       // "Campfire.glb"
    Crayfish: 9,
    Dock: 10,
    Fighter: 11,
    Fish: 12,
    FlowerGroup: 13,
    Grass: 14,
    Horse: 15,
    House: 16,
    Iceberg: 17,
    Island: 18,
    Ladybug: 19,
    Lionfish: 20,
    PinkFlowerCorail: 21,
    Rock: 22,
    Shack: 23,
    Shark: 24,
    Ship: 25,
    Tree: 26,
    Trout: 27,
    Whale: 28,
    WoodenSign: 29,
    Adventurer_1: 30,
    Adventurer: 31,
    Backpack: 32,
    Campfire_1: 33,
    Grass_1: 34,
    GrassWispy: 35,
    MountainGroup: 36,
    Mushroom_1: 37,
    Mushroom_2: 38,
    Mushroom: 39,
    PickupHealth: 40,
    PineTrees: 41,
    RockFlatGrass: 42,
    RockFlat: 43,
    Rocks: 44,
    StructureRoof: 45,
    TentHalf: 46,
    Tent: 47,
    WoodLogMoss: 48,
    WoodLog: 49,
    WorkbenchAnvil: 50,
    Workbench: 51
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
    playerId: number;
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
    destX: number;
    destY: number;
    destZ: number;
    velX: number;
    velY: number;
    velZ: number;
    finalAnimId: number;
    modelPath: string;
}

export const AVAILABLE_MODELS = [
    "Anchor.glb", "Anglerfish.glb", "BlueFlowers.glb", "Boat.glb", "Bridge.glb",
    "Butterfly Fish.glb", "Camp fire.glb", "Campfire.glb", "Crayfish.glb",
    "Dock.glb", "Fish.glb", "Flower Group.glb", "Grass.glb", "Horse.glb",
    "House.glb", "Iceberg.glb", "Island.glb", "Ladybug.glb", "Lionfish.glb",
    "PinkFlowerCorail.glb", "Rock.glb", "Shack.glb", "Shark.glb", "Ship.glb",
    "Tree.glb", "Trout.glb", "Whale.glb", "Wooden Sign.glb",
    "Adventurer (1).glb", "Adventurer.glb", "Backpack.glb", "Campfire (1).glb",
    "Grass (1).glb", "Grass Wispy.glb", "Mountain Group.glb", "Mushroom (1).glb",
    "Mushroom (2).glb", "Mushroom.glb", "Pickup Health.glb", "Pine Trees.glb",
    "Rock Flat Grass.glb", "Rock Flat.glb", "Rocks.glb", "Structure Roof.glb",
    "Tent Half.glb", "Tent.glb", "Wood Log with Moss.glb", "Wood Log.glb",
    "Workbench Anvil.glb", "Workbench.glb"
] as const;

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

