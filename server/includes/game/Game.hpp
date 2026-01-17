#ifndef GAME_HPP
#define GAME_HPP

#include <map>
#include <set>
#include <mutex>
#include <vector>
#include <memory>
#include <thread>
#include <atomic>
#include <chrono>
#include "net/Message.hpp"
#include "game/Entity.hpp"
#include "game/entities/Character.hpp"
#include "game/entities/SailShip.hpp"
#include "game/entities/Animal.hpp"
#include "game/entities/camps/Seasonic.hpp"
#include "game/Player.hpp"

class LobbyManager;
class WorldLoader;

using EntityMap = std::map<int, std::unique_ptr<Entity>>;

class Game {
    friend class WorldLoader;  // permet à WorldLoader d'accéder aux membres privés
    
public:
    Game(LobbyManager* manager, int id, int maxPlayers = 2);
    ~Game();

    // gestion des joueurs
    bool addPlayer(int clientSocket);
    void removePlayer(int clientSocket);
    bool hasPlayer(int clientSocket) const;
    int getPlayerId(int clientSocket) const;
    std::vector<int> getPlayersCopy() const;
    
    // état du jeu
    int getId() const;
    int getPlayerCount() const;
    int getMaxPlayers() const;
    bool isGameStarted() const;
    
    // chat
    void onChatReceive(int clientSocket, const char* message);
    
    // VR
    void onVRPositionReceive(int clientSocket, PacketVRPosition* position);
    
    // camps
    Camp* getCamp(size_t index);
    size_t getCampCount() const;
    
    // méthodes publiques de création d'entités pour WorldLoader
    Entity* createStaticEntity(float x, float y, float z, 
                                float rotX, float rotY, float rotZ, 
                                float scale, int animId, const std::string& model);
    
    template<typename T, typename... Args>
    T* createMovingEntity(Args&&... args) {
        T* entity = createEntityInternal<T>(std::forward<Args>(args)...);
        entity->setOnMove([this](Entity* e) { queueMove(e); });
        return entity;
    }
    
    template<typename CampT>
    CampT* addCampTyped(float x, float y, float z) {
        auto camp = std::make_unique<CampT>(x, y, z);
        camp->setCampId(nextCampId++);
        
        camp->setup(
            [this](float x, float y, float z, float rotX, float rotY, float rotZ, float scale, int animId, const std::string& model) {
                return createEntityInternal<Entity>(x, y, z, rotX, rotY, rotZ, scale, animId, model);
            },
            [this](float x, float y, float z, float rotX, float rotY, float rotZ, float scale, int animId, const std::string& model) {
                return createEntityInternal<Character>(x, y, z, rotX, rotY, rotZ, scale, animId, model);
            },
            [this](Entity* e) { queueMove(e); }
        );
        
        camp->setEntityRemover([this](Entity* e) { removeEntity(e); });
        
        CampT* ptr = camp.get();
        camps.push_back(std::move(camp));
        return ptr;
    }

private:
    LobbyManager* manager;
    int id;
    int maxPlayers;
    int nextPlayerId;
    std::atomic<bool> gameStarted{false};
    
    std::vector<int> clients;
    std::map<int, int> playerIds;
    mutable std::mutex mutex;
    
    EntityMap entities;
    std::vector<ChatMessageData> chatHistory;
    std::map<int, int> playerEntities;
    std::map<int, std::unique_ptr<Player>> players;
    std::map<int, PacketVRPosition> vrPlayers;
    int nextEntityId;
    int nextCampId;
    std::thread gameLoopThread;
    std::atomic<bool> isRunning;
    
    std::vector<std::unique_ptr<Camp>> camps;
    
    std::set<int> pendingMoves;
    int tickCounter = 0;
    static constexpr int BROADCAST_INTERVAL = 15;
    int currentWeather = 0;
    int weatherTimer = 0;
    static constexpr int WEATHER_CHANGE_INTERVAL = 2000;
    
    std::chrono::steady_clock::time_point startTime;
    static constexpr int GAME_DURATION_SECONDS = 30;
    
    // boucle de jeu
    void runAuthoritativeLoop();
    void onTick(float deltaTime);
    
    // réseau
    void broadcast(MessageType type, const void* data, int size);
    void flushPendingBroadcasts();
    void sendCampEntities(int clientSocket);
    void sendInitialState(int clientSocket);
    
    // gestion des entités
    void queueMove(Entity* entity);
    void removeEntity(Entity* entity);
    
    template<typename T, typename... Args>
    T* createEntityInternal(Args&&... args) {
        int eid = nextEntityId++;
        auto entity = std::make_unique<T>(eid, std::forward<Args>(args)...);
        T* ptr = entity.get();
        entities[eid] = std::move(entity);
        return ptr;
    }
    
    // chargement du monde
    void loadWorld();
    
    // logique de jeu
    int checkGameEnd();
    void cyclicWeatherChange();
    void checkAutoStart();
    void startGame();
    void onGameStarted();
};

#endif

