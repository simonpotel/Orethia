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
#include "game/entities/vehicles/SailShip.hpp"
#include "game/entities/animals/Animal.hpp"
#include "game/camps/types/Basic.hpp"
#include "game/entities/Troop.hpp"
#include "game/entities/TroopGroup.hpp"
#include "game/entities/troops/Viking.hpp"
#include "game/entities/troops/Support.hpp"
#include "game/entities/troops/Healer.hpp"
#include "game/entities/troops/Archer.hpp"
#include "game/entities/troops/Tank.hpp"
#include "game/entities/troops/AntiArmor.hpp"
#include "game/core/Player.hpp"
#include "game/core/Players.hpp"
#include "game/core/Network.hpp"
#include "game/modules/Chat.hpp"
#include "game/modules/VR.hpp"
#include "game/modules/Weather.hpp"
#include "game/modules/Time.hpp"

class LobbyManager;
class World;

using EntityMap = std::map<int, std::unique_ptr<Entity>>;

// classe principale qui gère une partie (entités, joueurs, camps, boucle de jeu)
class Game {
    friend class World;  // permet à World de créer les entités directement
    
public:
    Game(LobbyManager* manager, int id, int maxPlayers = 8);
    ~Game();

    // connexion/déconnexion des joueurs
    bool addPlayer(int clientSocket);
    void removePlayer(int clientSocket);
    bool hasPlayer(int clientSocket) const;
    int getPlayerId(int clientSocket) const;
    std::vector<int> getPlayersCopy() const;
    
    // infos de la partie
    int getId() const { return id; }
    int getPlayerCount() const { return players.getPlayerCount(); }
    int getMaxPlayers() const { return maxPlayers; }
    bool isGameStarted() const { return gameStarted; }
    int getMapSeed() const { return mapSeed; }
    int getMapRadius() const { return mapRadius; }
    int getMapWaterPercent() const { return mapWaterPercent; }
    const std::vector<PacketMapTile>& getGeneratedMapTiles() const { return generatedMapTiles; }

    // réception des messages réseau
    void onChatReceive(int clientSocket, const char* message);
    void onVRPositionReceive(int clientSocket, PacketVRPosition* position);
    void onCampInteract(int clientSocket, PacketCampInteract* packet);
    void onCampSendTroops(int clientSocket, PacketCampSendTroops* packet);

    // helper pour l'IA des troupes: gather nearby troops, split allies/enemies.
    void queryNearbyTroops(const Troop& self, float radius, std::vector<Troop*>& outAllies, std::vector<Troop*>& outEnemies) const;
    
    // accès aux camps
    Camp* getCamp(size_t index) { return index < camps.size() ? camps[index].get() : nullptr; }
    size_t getCampCount() const { return camps.size(); }
    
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
        auto camp = std::make_unique<CampT>(std::forward<Args>(args)...);
        camp->setCampId(nextCampId++);
        
        camp->setup(
            [this](float x, float y, float z, float rotX, float rotY, float rotZ, float scale, int animId, const std::string& model) {
                return createStaticEntity(x, y, z, rotX, rotY, rotZ, scale, animId, model);
            },
            [this](Entity* e) { queueMove(e); }
        );
        
        camp->setTroopSpawner([this](float x, float y, float z, int troopType) -> Entity* {
            return spawnTroop(x, y, z, troopType);
        });
        
        camp->setEntityRemover([this](Entity* e) { removeEntity(e); });
        
        CampT* ptr = camp.get();
        camps.push_back(std::move(camp));
        return ptr;
    }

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

    // groupes de troupes (squads) attachés aux camps ou en transit
    std::vector<std::unique_ptr<TroopGroup>> troopGroups;
    int nextTroopGroupId = 1;
    
    // systèmes qui gèrent différents aspects du jeu
    Network network;   // envoie les messages réseau
    Players players;   // gère les joueurs connectés
    Chat chat;         // gère le chat
    VR vr;             // gère les positions VR
    Weather weather;   // gère la météo
    Time time;         // gère le temps
    
    std::chrono::steady_clock::time_point startTime;
    static constexpr int GAME_DURATION_SECONDS = 30;

    static constexpr int MIN_PLAYERS_TO_START = 2;
    static constexpr int COUNTDOWN_INITIAL_SECONDS = 30;
    static constexpr int COUNTDOWN_FAST_SECONDS = 10;
    static constexpr int COUNTDOWN_FAST_THRESHOLD = 4;
    bool countdownActive{false};
    std::chrono::steady_clock::time_point countdownStart;
    int countdownDuration{0};
    int lastBroadcastedCountdown{-1};
    int mapSeed = 1;
    int mapRadius = 100;
    int mapWaterPercent = 15;
    std::vector<PacketMapTile> generatedMapTiles;
    
    // boucle principale du jeu (60 FPS)
    void runAuthoritativeLoop();
    void onTick(float deltaTime);
    void handleIncome(float deltaTime);
    
    // met en file d'attente un mouvement d'entité pour broadcast
    void queueMove(Entity* entity);
    void removeEntity(Entity* entity);
    
    // crée une troupe du type demandé
    Entity* spawnTroop(float x, float y, float z, int troopType);

    TroopGroup* createTroopGroup(int ownerId, int attachedCampId);
    void destroyTroopGroupIfEmpty(TroopGroup* group);
    TroopGroup* findTroopGroupById(int groupId);
    void removeTroopFromGroup(Troop* troop);
    
    float incomeTimer = 0.0f;
    int troopPrices[6] = {50, 75, 100, 60, 150, 125}; // Viking, Support, Healer, Archer, Tank, Anti-Armor
    int goldPerCamp = 25;
    float incomeInterval = 10.0f;
    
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
        return ptr;
    }
    
    // charge tous les éléments du monde (arbres, camps, animaux, etc.)
    void loadWorld();
    
    // vérifie si la partie est terminée
    int checkGameEnd();
    void checkAutoStart();
    void startGame();
    void onGameStarted();
    void updateCountdown();
    void endGameWithReason(int winnerId, int reason);
};

#endif

