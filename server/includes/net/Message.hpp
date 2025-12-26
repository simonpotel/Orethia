#ifndef MESSAGE_H
#define MESSAGE_H

#include <cstring>
#include <cstddef>
#include <vector>

// commun avec client/src/network/client/messageTypes.ts

enum class MessageType {
    PING = 0x1,
    PONG = 0x2,
    JOIN_LOBBY = 0x3,
    S2C_LOBBY_LIST = 0x4,
    S2C_LOBBY_JOINED = 0x5,
    S2C_ENTITY_CREATE = 0x7,
    S2C_ENTITY_UPDATE = 0x8,
    S2C_ENTITY_DELETE = 0x9,
    S2C_BATCH = 0xA // batch de plusieurs packets du même type
};

enum class EntityType {
    House = 1,
    Whale = 2,
    CampFire = 3,
    Ship = 4,
    Island = 5,
    Shark = 6,
    Dock = 7,
    Bridge = 8,
    Horse = 9,
    PinkFlowerCorail = 10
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
    char modelPath[64];
};

static const char* AVAILABLE_MODELS[] = {
    "Anchor.glb", "Anglerfish.glb", "BlueFlowers.glb", "Boat.glb", "Bridge.glb",
    "Butterfly Fish.glb", "Camp fire.glb", "Campfire.glb", "Crayfish.glb",
    "Dock.glb", "Fish.glb", "Flower Group.glb", "Grass.glb", "Horse.glb",
    "House.glb", "Iceberg.glb", "Island.glb", "Ladybug.glb", "Lionfish.glb",
    "PinkFlowerCorail.glb", "Rock.glb", "Shack.glb", "Shark.glb", "Ship.glb",
    "Tree.glb", "Trout.glb", "Whale.glb", "Wooden Sign.glb"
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
