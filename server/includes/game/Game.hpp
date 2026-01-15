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

class Lobby;

using EntityMap = std::map<int, std::unique_ptr<Entity>>;

class Game {
public:
    Game(Lobby* lobby);
    ~Game();

    void addPlayer(int clientSocket);
    void removePlayer(int clientSocket);
    void onTick(float deltaTime);
    void onChatReceive(int clientSocket, const char* message);
    void onGameStarted();
    void reset();
    
    Camp* getCamp(size_t index) { return index < camps.size() ? camps[index].get() : nullptr; }
    size_t getCampCount() const { return camps.size(); }

private:
    Lobby* lobby;
    EntityMap entities;
    std::vector<int> clients;
    std::vector<ChatMessageData> chatHistory;
    std::map<int, int> playerEntities;
    std::recursive_mutex mutex;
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
    
    bool gameStarted = false;
    std::chrono::steady_clock::time_point startTime;
    static constexpr int GAME_DURATION_SECONDS = 10;
    
    void runAuthoritativeLoop();
    void broadcast(MessageType type, const void* data, int size);
    void queueMove(Entity* entity);
    void flushPendingBroadcasts();
    void loadWorld();
    void removeEntity(Entity* entity);
    void sendCampEntities(int clientSocket);
    void checkGameEnd();
    void cyclicWeatherChange();
    
    template<typename T, typename... Args>
    T* createEntity(Args&&... args) {
        int id = nextEntityId++;
        auto entity = std::make_unique<T>(id, std::forward<Args>(args)...);
        T* ptr = entity.get();
        entities[id] = std::move(entity);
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
