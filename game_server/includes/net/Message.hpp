#ifndef MESSAGE_H
#define MESSAGE_H

#include <cstring>
#include <cstddef>
#include <vector>
#include <cstdint>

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
    S2C_BATCH = 0xA,
    S2C_ENTITY_MOVE = 0xB,
    C2S_CHAT_SEND = 0xC,
    S2C_CHAT_LIST = 0xD,
    S2C_CHAT_NEW = 0xE,
    S2C_CAMP_ENTITIES = 0xF,
    S2C_GAME_START = 0x10,
    S2C_GAME_END = 0x11,
    S2C_WEATHER_CHANGE = 0x12,
    S2C_PLAYER_GOLD_UPDATE = 0x13,
    C2S_VR_POSITION = 0x14,       
    S2C_VR_PLAYER_UPDATE = 0x15,
    C2S_CAMP_INTERACT = 0x16,
    S2C_TROOP_CREATE = 0x17,
    S2C_TROOP_UPDATE = 0x18,
    S2C_TROOP_DELETE = 0x19,
    S2C_TROOP_STAT_UPDATE = 0x1B,
    S2C_EFFECT_CREATE = 0x1C,
    C2S_CAMP_SEND_TROOPS = 0x1D,
    S2C_TIME_UPDATE = 0x1E,
    S2C_START_LOAD = 0x1F,
    S2C_START_END = 0x20,
    C2S_AUTHENTICATE = 0x21,
    S2C_AUTH_RESULT = 0x22,
    S2C_MAP_CONFIG = 0x23,
    S2C_MAP_TILE = 0x24,
    S2C_LOBBY_COUNTDOWN = 0x25,
    S2C_GAME_CONFIG = 0x26,
    C2S_LOBBY_CREATE = 0x27,
    C2S_LOBBY_JOIN_CODE = 0x28,
    S2C_LOBBY_CODE = 0x29,
    S2C_LOBBY_PLAYERS = 0x2A,
    C2S_LOBBY_START = 0x2B,
    C2S_LOBBY_LEAVE = 0x2C,
    C2S_LOBBY_CHECK = 0x2D,
    S2C_LOBBY_STATUS = 0x2E,
    // territoire : liste des regions et notification de prise de contrôle complète
    S2C_REGION_LIST = 0x2F,
    S2C_REGION_CONTROL = 0x30,
    C2S_SHIP_ORDER = 0x31,
    C2S_TROOP_MOVE_TO = 0x32,
    S2C_PLAYER_ELIMINATED = 0x33,
    S2C_TROOP_MODELS = 0x34,
    S2C_INCOME_TIMER = 0x35,
    // sync de démarrage : le serveur annonce le début, attend les confirmations LOADED de tous les clients
    S2C_GAME_PREPARE = 0x36,
    C2S_GAME_LOADED = 0x37,
    C2S_USE_SKILL = 0x38,
    S2C_SKILL_COOLDOWN_UPDATE = 0x39,
    S2C_SKILL_LIST = 0x3A
};

enum class AIDifficulty : int {
    DRENGR = 0,
    HERSIR = 1,
    JARL = 2
};

constexpr int CUSTOM_BIOME_MAX_COUNT = 16;
constexpr int CUSTOM_ISLAND_COUNT_DISABLED = -1;
constexpr int CUSTOM_ISLAND_MAX_COUNT = 6;

struct PacketLobbyPlayers {
    int count;
    struct PlayerEntry {
        int id;
        char pseudo[32];
        char avatar[128];
        uint8_t isAI;
    } players[10];
};

struct PacketLobbyJoinCode {
    char code[8];
};

struct PacketLobbyCode {
    char code[8];
};

struct PacketLobbyCreate {
    int seed;
    int radius;
    int islandCount;
    int maxPlayers;
    int isCustom; // !=0 = lobby privé (onglet Lobby), 0 = lobby normal listé dans le browser
    int aiCount;  // nombre d'IA incluses dans le total maxPlayers
    int aiDifficulty;
    int biomeCount;
    int biomePercents[CUSTOM_BIOME_MAX_COUNT];
};

struct PacketAuthenticate {
    char token[1024];
};

struct PacketAuthResult {
    bool success;
    int userId;
};

enum class EffectType : int {
    HEAL = 0x1,
    MAGIC = 0x2,
    POISON = 0x3,
    SHIELD = 0x4,
    CROSSBOW_BOLT = 0x5,
    MELEE_HIT = 0x6,
    ARROW = 0x7,
    EXPLOSION = 0x8,
    MAGIC_HIT = 0x9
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
    int maxPlayers;
    int reason; // 0=ok, 1=full, 2=started, 3=not_found
};

struct EntityState {
    int id;
    float x, y, z;
    float rotX, rotY, rotZ;
    float scale;
    int animId;
    float destX, destY, destZ;
    float velX, velY, velZ;
    int finalAnimId;
    char modelPath[256];
    bool collision;
    float bbHalfX;
    float bbHalfY;
    float bbHalfZ;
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

struct PacketCampEntities {
    int campId;
    float x, y, z;
    int troopCount;
    int otherCount;
    int troopIds[50];
    int otherIds[50];
    int ownerId;
    float captureProgress;      // 0.0 à 1.0
    int capturingPlayerId;      // joueur en train de capturer (0 = personne)
    int campType;               // 0 = camp, 1 = port
    float recruitmentCooldownRemaining;
    float recruitmentCooldownTotal;
    int troopPriceMultiplier;
};

struct PacketGameStart {
    int dummy;
};

// envoyé une fois que le créateur a appuyé sur "lancer la partie".
// Le client doit terminer son chargement local puis répondre par C2S_GAME_LOADED.
struct PacketGamePrepare {
    int expectedPlayers; // nombre de joueurs humains attendus
};

struct PacketGameLoaded {
    int dummy;
};

struct PacketGameEnd {
    int winnerId;
    int reason; // 0 = conquest, 1 = forfeit, 2 = last_standing
};

struct PacketLobbyCountdown {
    int secondsLeft; // -1 = cancelled
};

struct PacketWeatherChange {
    int weatherId; // 0 = sunny, 1 = rainy, 2 = snowy, 3 = night
};

struct PacketTimeUpdate {
    float timeOfDay; // 0.0 to 1.0 (0.0 = midnight, 0.5 = noon, etc.)
};

struct PacketPlayerGoldUpdate {
    int playerId;
    int gold;
};

struct PacketVRPosition {
    float x, y, z;           // position de la caméra/tête
    float rotX, rotY, rotZ;  // rotation de la caméra/tête
    bool isActive;           // true si en mode VR, false si quitte le mode VR
};

struct PacketVRPlayerUpdate {
    int playerId;
    float x, y, z;
    float rotX, rotY, rotZ;
    bool isActive;           // si false, le joueur a quitté le mode VR
};

struct PacketCampInteract {
    int campId;
    int actionType; // 1 = spawn troop
    int troopType;  // type de troupe à spawn (TroopType enum)
};

// ordre de déplacement camp->camp (envoi de troupes)
struct PacketCampSendTroops {
    int fromCampId;
    int toCampId;
    int mode;   // 0 = all troops
    int count;  // mode 2: boat type
    int troopCount;
    int troopIds[50];
};

// état d'une troupe (stats de combat)
struct TroopState {
    int id;          // entity id
    int troopType;   // TroopType enum
    int campId;      // camp d'appartenance
    int price;
    int hp;
    int maxHp;
    int damage;
    float hitSpeed;
    float buildTime;
    float walkSpeed;
    float range;
    int ownerId;
};

struct PacketTroopCreate {
    EntityState entityState;
    TroopState troopState;
};

struct PacketTroopUpdate {
    TroopState troopState;
};

struct PacketTroopDelete {
    int id;
};

// mise à jour d'une stat individuelle d'une troupe
struct PacketTroopStatUpdate {
    int id;
    int statType;   // 0=price, 1=hp, 2=maxHp, 3=damage, 4=hitSpeed, 5=buildTime, 6=walkSpeed, 7=range
    float value;
};

struct PacketEffectCreate {
    int effectId;   // index de l'effet (0x1 pour heal)
    int entityId;   // l'id de l'entité sur laquelle l'effet est centré
    float x, y, z;  // position de l'effet (si pas d'entité)
    float duration; // durée de l'effet en secondes
};

struct PacketMapConfig {
    int seed;
    int radius;
    int islandCount;  // nombre de petites iles satellites demandees pour les lobbies custom
    int tileCount;    // nb de tiles que le client va recevoir pour cette map
};

struct PacketMapTile {
    int16_t q;
    int16_t r;
    uint8_t rotation;   // 0..5
    uint8_t level;      // 0..4
    uint8_t biome;      // 0=spring, 1=summer, 2=fall, 3=winter
    char mesh[32];      // ex: "hex_grass", "hex_coast_A"
};

struct PacketGameConfig {
    int troopPrices[7];     // VIKING..ANTI_ARMOR, MORTER
    int goldPerCamp;
    float incomeInterval;
};

struct PacketIncomeTimer {
    float timeUntilNextIncome;  // secondes restantes avant le prochain revenu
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
struct PacketLobbyCheck {
    int lobbyId;
};

struct PacketLobbyStatus {
    int lobbyId;
    bool exists;
    bool started;
};

// description statique d'une region territoriale (envoyée 1x au join)
// les ids de camps sont strictement bornés par la taille du tableau pour éviter tout overflow
struct PacketRegion {
    int regionId;
    int campCount;          // nb effectif d'ids valides dans campIds
    int campIds[16];        // borne dure : aucune region ne peut contenir plus de 16 camps
    float colorR, colorG, colorB;
    float centerX, centerZ;
    int controllingPlayerId; // 0 = aucun, sinon playerId qui contrôle l'intégralité
};

// notification : la region change de statut de contrôle (gain ou perte d'un joueur)
struct PacketRegionControl {
    int regionId;
    int controllingPlayerId; // 0 = plus aucun joueur ne contrôle l'intégralité
};

struct PacketShipOrder {
    int shipId;
    int targetCampId; // -1 = cancel order
    float targetX;
    float targetZ;
};

struct PacketPlayerEliminated {
    int playerId;
};

// liste des modèles GLTF à précharger côté client pour éviter les chargements en pleine partie.
struct PacketTroopModels {
    int count;
    struct TroopModelEntry {
        int troopType;
        char modelPath[256];
    } entries[16];
};

struct PacketTroopMoveTo {
    int troopCount;    
    int troopIds[50];  
    float targetX;
    float targetZ;
    int mode;
};

struct PacketUseSkill {
    int skillId;
    int troopCount;
    int troopIds[50];
};

struct PacketSkillCooldownUpdate {
    int skillId;
    float remaining;
    float total;
};

struct PacketSkillEntry {
    int id;
    int troopType;
    float cooldown;
    char name[32];
    char icon[8];
    char color[16];
    char description[128];
};

struct PacketSkillList {
    int count;
    PacketSkillEntry skills[32];
};

#pragma pack(pop)



class Message {
public:
    static bool send(int socket, MessageType type, const void* data, int size);
    static bool receive(int socket, MessageHeader& header, void*& data);
    // envoie une série de packets en les découpant automatiquement en plusieurs batchs si nécessaire
    static bool sendBatches(int socket, MessageType packetType, const std::vector<const void*>& packets, int packetSize);

private:
    static const int MAX_BATCH_SIZE = 128 * 1024; // 128KB max par batch
    // envoie un seul paquet batch (fonction interne)
    static bool sendRawBatch(int socket, MessageType packetType, const std::vector<const void*>& packets, int startIdx, int count, int packetSize);
};

#endif
