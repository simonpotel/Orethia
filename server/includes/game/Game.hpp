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

using EntityMap = std::map<int, std::unique_ptr<Entity>>;

class Game {
public:
    Game(LobbyManager* manager, int id, int maxPlayers = 2);
    ~Game();

    bool addPlayer(int clientSocket);
    void removePlayer(int clientSocket);
    bool hasPlayer(int clientSocket) const;
    int getPlayerId(int clientSocket) const;
    const std::vector<int>& getPlayers() const;
    
    int getId() const;
    int getPlayerCount() const;
    int getMaxPlayers() const;
    bool isGameStarted() const;
    
    void onChatReceive(int clientSocket, const char* message);
    
    Camp* getCamp(size_t index);
    size_t getCampCount() const;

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
    
    void runAuthoritativeLoop();
    void onTick(float deltaTime);
    void broadcast(MessageType type, const void* data, int size);
    void queueMove(Entity* entity);
    void flushPendingBroadcasts();
    void loadWorld();
    void removeEntity(Entity* entity);
    void sendCampEntities(int clientSocket);
    void sendInitialState(int clientSocket);
    int checkGameEnd();
    void cyclicWeatherChange();
    void checkAutoStart();
    void startGame();
    void onGameStarted();
    
    template<typename T, typename... Args>
    T* createEntity(Args&&... args) {
        int eid = nextEntityId++;
        auto entity = std::make_unique<T>(eid, std::forward<Args>(args)...);
        T* ptr = entity.get();
        entities[eid] = std::move(entity);
        return ptr;
    }
    
    template<typename CampT>
    CampT* addCamp(float x, float y, float z) {
        auto camp = std::make_unique<CampT>(x, y, z);
        camp->setCampId(nextCampId++);
        
        camp->setup(
            [this](float x, float y, float z, float rotX, float rotY, float rotZ, float scale, int animId, const std::string& model) {
                return createEntity<Entity>(x, y, z, rotX, rotY, rotZ, scale, animId, model);
            },
            [this](float x, float y, float z, float rotX, float rotY, float rotZ, float scale, int animId, const std::string& model) {
                return createEntity<Character>(x, y, z, rotX, rotY, rotZ, scale, animId, model);
            },
            [this](Entity* e) { queueMove(e); }
        );
        
        camp->setEntityRemover([this](Entity* e) { removeEntity(e); });
        
        CampT* ptr = camp.get();
        camps.push_back(std::move(camp));
        return ptr;
    }
};

#endif
