#ifndef MESSAGE_H
#define MESSAGE_H

#include <cstring>
#include <cstddef>
#include <vector>

// commun avec client/src/network/client/messageTypes.ts

// Force byte alignment to ensure consistent memory layout across different OS/Compilers
#pragma pack(push, 1)

enum class MessageType : int {
    PING = 0x1,
    PONG = 0x2,
    JOIN_LOBBY = 0x3,
    S2C_LOBBY_LIST = 0x4,
    S2C_LOBBY_JOINED = 0x5,
    S2C_ENTITY_CREATE = 0x7,
    S2C_ENTITY_UPDATE = 0x8, 
    S2C_ENTITY_DELETE = 0x9,
    S2C_BATCH = 0xA, // batch de plusieurs packets du même type
    S2C_ENTITY_MOVE = 0xB,
    C2S_CHAT_SEND = 0xC,
    S2C_CHAT_LIST = 0xD,
    S2C_CHAT_NEW = 0xE
};

enum class EntityType {
    Anchor = 1,
    Anglerfish = 2,
    BlueFlowers = 3,
    Boat = 4,
    Bridge = 5,
    ButterflyFish = 6,
    CampFire_Space = 7, 
    Campfire = 8,       
    Crayfish = 9,
    Dock = 10,
    Fighter = 11,
    Fish = 12,
    FlowerGroup = 13,
    Grass = 14,
    Horse = 15,
    House = 16,
    Iceberg = 17,
    Island = 18,
    Ladybug = 19,
    Lionfish = 20,
    PinkFlowerCorail = 21,
    Rock = 22,
    Shack = 23,
    Shark = 24,
    Ship = 25,
    Tree = 26,
    Trout = 27,
    Whale = 28,
    WoodenSign = 29,
    Adventurer_1 = 30,
    Adventurer = 31,
    Backpack = 32,
    Campfire_1 = 33,
    Grass_1 = 34,
    GrassWispy = 35,
    MountainGroup = 36,
    Mushroom_1 = 37,
    Mushroom_2 = 38,
    Mushroom = 39,
    PickupHealth = 40,
    PineTrees = 41,
    RockFlatGrass = 42,
    RockFlat = 43,
    Rocks = 44,
    StructureRoof = 45,
    TentHalf = 46,
    Tent = 47,
    WoodLogMoss = 48,
    WoodLog = 49,
    WorkbenchAnvil = 50,
    Workbench = 51
};

struct LobbyInfo {
    int id;
    int playerCount;
    int maxPlayers;
};

struct PacketLobbyList {
    int count;
    LobbyInfo lobbies[10];
};

struct PacketJoinLobby {
    int lobbyId;
};

struct PacketLobbyJoined {
    int lobbyId;
    bool success;
    int playerId;
};

struct EntityState {
    int id;
    EntityType type;
    float x, y, z;
    float rotX, rotY, rotZ;
    float scale;
    int animId;
    float destX, destY, destZ; 
    float velX, velY, velZ;
    int finalAnimId;
    char modelPath[64];
};

static const char* AVAILABLE_MODELS[] = {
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
};

struct PacketEntityCreate {
    EntityState state;
};

struct PacketEntityUpdate {
    EntityState state;
};

struct PacketEntityDelete {
    int id;
};

struct PacketEntityMove {
    int id;
    float x, y, z;
    float rotX, rotY, rotZ;
    float destX, destY, destZ;
    float velX, velY, velZ;
    int moveAnimId;
    int finalAnimId;
};

struct PacketChatSend {
    char message[256];
};

struct ChatMessageData {
    char sender[64];
    char message[256];
};

struct PacketChatList {
    int count;
    ChatMessageData messages[20];
};

struct PacketChatNew {
    ChatMessageData message;
};

struct MessageHeader {
    MessageType type;
    int size;
};

// header pour les batch packets
// contient le type des packets individuels et leur nombre
struct BatchHeader {
    MessageType packetType;
    int count;
    int packetSize; // taille de chaque packet individuel
};
#pragma pack(pop)



class Message {
public:
    static bool send(int socket, MessageType type, const void* data, int size);
    static bool receive(int socket, MessageHeader& header, void*& data);
    // envoie une série de packets en les découpant automatiquement en plusieurs batchs si nécessaire
    static bool sendBatches(int socket, MessageType packetType, const std::vector<const void*>& packets, int packetSize);

private:
    static const int MAX_BATCH_SIZE = 64 * 1024; // 64KB max par batch
    // envoie un seul paquet batch (fonction interne)
    static bool sendRawBatch(int socket, MessageType packetType, const std::vector<const void*>& packets, int startIdx, int count, int packetSize);
};

#endif
