#ifndef GAME_HPP
#define GAME_HPP

#include <type_traits>
#include <utility>

#include <map>
#include <set>
#include <mutex>
#include <vector>
#include <memory>
#include <thread>
#include <atomic>
#include <chrono>
#include "net/Message.hpp"
#include "game/entities/Entity.hpp"
#include "game/camps/Region.hpp"
#include "game/camps/types/Basic.hpp"
#include "game/entities/Troop.hpp"
#include "game/entities/TroopGroup.hpp"
#include "game/entities/troops/Viking.hpp"
#include "game/entities/troops/Support.hpp"
#include "game/entities/troops/Healer.hpp"
#include "game/entities/troops/Archer.hpp"
#include "game/entities/troops/Tank.hpp"
#include "game/entities/troops/AntiArmor.hpp"
#include "game/entities/troops/Morter.hpp"
#include "game/entities/vehicles/SailShip.hpp"
#include "game/core/Player.hpp"
#include "game/core/Players.hpp"
#include "game/core/Network.hpp"
#include "game/modules/Chat.hpp"
#include "game/modules/VR.hpp"
#include "game/modules/Weather.hpp"
#include "game/modules/Time.hpp"
#include "game/skills/Skill.hpp"

class LobbyManager;
class World;
namespace ai {
    class AI;
    class Drengr;
    class Hersir;
    class Jarl;
    class Strategy;
    struct ThinkContext;
    bool buildThinkContext(Game& game, int playerId, ThinkContext& ctx);
}

using EntityMap = std::map<int, std::unique_ptr<Entity>>;

// classe principale qui gère une partie (entités, joueurs, camps, boucle de jeu)
class Game {
    friend class World;  // permet à World de créer les entités directement
    friend class ai::AI;
    friend class ai::Drengr;
    friend class ai::Hersir;
    friend class ai::Jarl;
    friend bool ai::buildThinkContext(Game& game, int playerId, ai::ThinkContext& ctx);
    
public:
    Game(LobbyManager* manager, int id, int maxPlayers = 8, int seed = -1, int radius = 100, int islandCount = CUSTOM_ISLAND_COUNT_DISABLED, bool isCustom = false, int aiCount = 0, int aiDifficulty = static_cast<int>(AIDifficulty::HERSIR), const std::vector<int>& biomePercents = {}, bool isRanked = false);
    ~Game();

    // connexion/déconnexion des joueurs
    bool addPlayer(int clientSocket);
    void removePlayer(int clientSocket);
    void rebindPlayerSocket(int oldSocket, int newSocket);
    bool hasPlayer(int clientSocket) const;
    bool tryHasPlayer(int clientSocket) const;
    int getPlayerId(int clientSocket) const;

    
    // informations statiques sur le lobby et la map
    int getId() const { return id; }
    int getPlayerCount() const { return players.getPlayerCount(); }
    int getHumanPlayerCount() const { return players.getHumanPlayerCount(); }
    int getTotalPlayerCount() const { return players.getTotalPlayerCount(); }
    int getMaxPlayers() const { return maxPlayers; }
    bool isGameStarted() const { return gameStarted; }
    int getMapSeed() const { return mapSeed; }         // seed utilisée pour générer le terrain
    int getMapRadius() const { return mapRadius; }     // rayon de l'hexagone monde
    int getMapIslandCount() const { return mapIslandCount; }
    const std::vector<PacketMapTile>& getGeneratedMapTiles() const { return generatedMapTiles; } // données géométriques
    std::vector<PacketMapTile>& getGeneratedMapTiles() { return generatedMapTiles; } 
    const EntityMap& getEntities() const { return entities; }
    int getTroopPrice(int troopType) const { return troopType >= 0 && troopType < 7 ? troopPrices[troopType] : 0; }
    int getCampTroopPrice(const Camp* camp, int troopType) const;

    // réception des messages réseau
    void onChatReceive(int clientSocket, const char* message);
    void sendChatMessage(const char* sender, const char* message);
    void onVRPositionReceive(int clientSocket, PacketVRPosition* position);
    void onCampInteract(int clientSocket, PacketCampInteract* packet);
    void onCampSendTroops(int clientSocket, PacketCampSendTroops* packet);
    void onShipOrder(int clientSocket, PacketShipOrder* packet);
    void onTroopMoveTo(int clientSocket, PacketTroopMoveTo* packet);
    void onUseSkill(int clientSocket, PacketUseSkill* packet);

    bool isStarted() const { return gameStarted; }
    bool isCustom() const { return customLobby; }
    bool isRanked() const { return rankedMatch; }
    const Player* getPlayerById(int playerId) const { return players.getPlayer(playerId); }
    
    // helper pour l'IA des troupes: gather nearby troops, split allies/enemies.
    void queryNearbyTroops(const Troop& self, float radius, std::vector<Troop*>& outAllies, std::vector<Troop*>& outEnemies) const;
    
    void startGame();
    // appelé quand un client confirme qu'il a fini de charger (C2S_GAME_LOADED)
    void onClientLoaded(int clientSocket);

    // accès aux camps
    Camp* getCamp(size_t index) { return index < camps.size() ? camps[index].get() : nullptr; }
    size_t getCampCount() const { return camps.size(); }
    Camp* getCampById(int campId) const;

    // accès aux regions (territoires regroupant plusieurs camps)
    const std::vector<Region>& getRegions() const { return regions; }
    std::vector<Region>& getRegions() { return regions; }
    
    Entity* createStaticEntity(float x, float y, float z, 
                                float rotX, float rotY, float rotZ, 
                                float scale, int animId, const std::string& model);
    
    // les entités mouvantes sont automatiquement marquées collision=true
    template<typename T, typename... Args>
    T* createMovingEntity(Args&&... args) {
        T* entity = createEntityInternal<T>(std::forward<Args>(args)...);
        entity->setOnMove([this](Entity* e) { queueMove(e); });
        entity->setCollision(true);
        return entity;
    }
    
    // ajoute un camp avec ses entités
    template<typename CampT, typename... Args>
    CampT* addCampTyped(Args&&... args) {
        auto camp = std::make_unique<CampT>(*this, std::forward<Args>(args)...);
        camp->setCampId(nextCampId++);
        camp->initialize();
        
        CampT* ptr = camp.get();
        camps.push_back(std::move(camp));
        return ptr;
    }

    // crée une troupe du type demandé
    Entity* spawnTroop(float x, float y, float z, int troopType);
    Entity* spawnBoatFromPort(int portCampId, int destinationPortCampId, int boatType, bool pingPong = false, int ownerId = 0);
    void removeEntity(Entity* entity);
    void applyCampDamage(Troop* target, int damage);
    void spawnWorldEffect(int effectId, int entityId, float x, float y, float z, float duration);

    bool isPositionWater(float x, float z) const;
    void snapPositionToLand(float& x, float& z) const;
    bool findNearestWaterPosition(float x, float z, float& outX, float& outZ) const;

    void broadcastTroopStatUpdate(int troopId, int statType, float value);

    void sendSkillListToClient(int clientSocket) const;
    const std::vector<std::unique_ptr<Skill>>& getSkills() const { return skills_; }

private:
    LobbyManager* manager;
    int id;
    int maxPlayers;
    std::atomic<bool> gameStarted{false};
    
    // liste des sockets clients connectés
    std::vector<int> clients;
    mutable std::mutex mutex;
    
    // toutes les entités du jeu (arbres, rochers, personnages, etc.)
    EntityMap entities;
    int nextEntityId;
    int nextCampId;
    
    // thread qui fait tourner la boucle de jeu
    std::thread gameLoopThread;
    std::atomic<bool> isRunning;
    
    // liste des camps (points stratégiques)
    std::vector<std::unique_ptr<Camp>> camps;

    // regions = clusters de camps représentant un territoire ; le contrôle complet
    // d'une region donne des bonus passifs (or supplémentaire + spawn de troupes).
    std::vector<Region> regions;

    // groupes de troupes (squads) attachés aux camps ou en transit
    std::vector<std::unique_ptr<TroopGroup>> troopGroups;
    int nextTroopGroupId = 1;
    
    // player skill cooldowns: PlayerId -> (SkillId -> CooldownRemaining)
    std::map<int, std::map<int, float>> playerSkillCooldowns;
    
    // systèmes qui gèrent différents aspects du jeu
    Network network;   // envoie les messages réseau
    Players players;   // gère les joueurs connectés
    Chat chat;         // gère le chat
    VR vr;             // gère les positions VR
    Weather weather;   // gère la météo
    Time time;         // gère le temps
    


    static constexpr int MIN_PLAYERS_TO_START = 2;
    static constexpr int COUNTDOWN_INITIAL_SECONDS = 30;
    static constexpr int COUNTDOWN_FAST_SECONDS = 10;
    static constexpr int COUNTDOWN_FAST_THRESHOLD = 4;
    bool countdownActive{false};
    std::chrono::steady_clock::time_point countdownStart;
    int countdownDuration{0};
    int lastBroadcastedCountdown{-1};
    int mapSeed = 1337;
    int mapRadius = 100;
    int mapIslandCount = CUSTOM_ISLAND_COUNT_DISABLED;
    // les lobbies custom (créés depuis l'onglet Lobby) ne sont pas listés dans le browser
    // et n'auto-démarrent pas : l'hôte doit lancer manuellement la partie
    bool customLobby = false;
    bool rankedMatch = false;
    int configuredAICount = 0;
    int configuredAIDifficulty = static_cast<int>(AIDifficulty::HERSIR);
    std::vector<int> customBiomePercents;
    bool aiPlayersInitialized = false;
    // état du protocole de démarrage synchronisé (LOADED/READY).
    // prepareInProgress=true entre l'envoi de S2C_GAME_PREPARE et le broadcast effectif
    // de S2C_GAME_START. loadedClients contient les sockets ayant confirmé.
    bool prepareInProgress = false;
    std::set<int> loadedClients;
    std::chrono::steady_clock::time_point prepareDeadline;
    std::vector<PacketMapTile> generatedMapTiles;
    bool allowSameOwnerCombat_ = false;
    std::map<int, int> playerToUserId;
    std::set<int> eliminatedPlayers; // joueurs ayant perdu tous leurs camps ET toutes leurs troupes
    std::chrono::steady_clock::time_point gameStartTime;
    std::unique_ptr<ai::AI> aiManager;
    std::vector<std::unique_ptr<Skill>> skills_;
    std::map<int, float> pendingTroopDeaths;

    void registerSkills();
    void beginTroopDeath(Troop* troop);
    void deleteTroopNow(int troopId);


    // boucle principale du jeu (60 FPS)
    void runAuthoritativeLoop();
    void onTick(float deltaTime);
    void tickNavalCombat(float deltaTime);
    void handleIncome(float deltaTime);
    
    // met en file d'attente un mouvement d'entité pour broadcast
    void queueMove(Entity* entity);

    TroopGroup* createTroopGroup(int ownerId, int attachedCampId);
    void destroyTroopGroupIfEmpty(TroopGroup* group);
    TroopGroup* findTroopGroupById(int groupId);
    void removeTroopFromGroup(Troop* troop);
    bool disembarkTransportShip(SailShip* ship);
    
    float incomeTimer = 0.0f;
    float incomeTimerBroadcastAccum = 0.0f; // accumule le temps pour broadcast S2C_INCOME_TIMER chaque seconde
    float campCaptureBroadcastAccum = 0.0f;
    int troopPrices[7] = {50, 75, 100, 60, 150, 125, 80}; // Viking, Support, Healer, Archer, Tank, Anti-Armor, Morter
    std::map<int, int> neutralCampPriceMultiplierByPlayer;
    int goldPerCamp = 25;
    // bonus or par camp d'une region intégralement contrôlée (ajouté au revenu de base)
    int regionGoldBonusPerCamp = 25;
    // nb de troupes gratuites distribuées au joueur lors de la prise totale d'une region (par camp)
    int regionUnitBonusPerCamp = 1;
    float incomeInterval = 10.0f;

    // recalcule le contrôle de chaque region après tout changement de propriétaire de camp.
    // émet S2C_REGION_CONTROL et déclenche les bonus de prise (troupes) pour les transitions.
    std::set<int> updateRegionControl();
    // accorde le bonus d'unités au joueur qui vient de prendre l'intégralité d'une region.
    void grantRegionUnitBonus(const Region& region, int playerId);
    
    // crée une entité et l'ajoute à la map
    template<typename T, typename... Args>
    T* createEntityInternal(Args&&... args) {
        int eid = nextEntityId++;
        auto entity = std::make_unique<T>(eid, std::forward<Args>(args)...);
        
        entity->setEffectCallback([this](int eid, int effId, float x, float y, float z, float dur) {
            PacketEffectCreate p;
            p.effectId = effId;
            p.entityId = eid;
            p.x = x;
            p.y = y;
            p.z = z;
            p.duration = dur;
            network.broadcast(MessageType::S2C_EFFECT_CREATE, &p, sizeof(p));
        });

        entity->setOnAnimChange([this](Entity* e) {
            PacketEntityUpdate p;
            p.state = e->getState();
            network.broadcast(MessageType::S2C_ENTITY_UPDATE, &p, sizeof(p));
        });

        T* ptr = entity.get();
        entities[eid] = std::move(entity);
        
        // notify initial creation if needed (but usually handled by InitialState broadcast)
        return ptr;
    }
    
    
    // vérifie si la partie est terminée
    int checkGameEnd();
    void checkAutoStart();
    void onGameStarted();
    void updateCountdown();
    void broadcastPlayerList();
    void endGameWithReason(int winnerId, int reason);
    void initializeAIPlayers();
    bool handleCampInteractForPlayer(int playerId, PacketCampInteract* packet);
    int handleCampSendTroopsForPlayer(int playerId, PacketCampSendTroops* packet);
};

#endif
