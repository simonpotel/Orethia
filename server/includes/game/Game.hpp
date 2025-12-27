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
#include "../net/Message.hpp"
#include "../entities/Entities.hpp"

class Lobby;

class Game {
public:
    Game(Lobby* lobby);
    ~Game();

    int addPlayer(int clientSocket);
    void removePlayer(int clientSocket);
    void onTick(float deltaTime);

private:
    Lobby* lobby;
    EntityMap entities;
    std::vector<int> clients;
    std::map<int, int> playerEntities;
    std::recursive_mutex mutex;
    int nextEntityId;
    std::thread gameLoopThread;
    std::atomic<bool> isRunning;
    
    // queues pour batch les callbacks
    std::set<int> pendingMoves;
    std::set<int> pendingRotations;
    std::set<int> pendingPositions;
    int tickCounter = 0;
    static constexpr int BROADCAST_INTERVAL = 15; // envoie tous les N ticks
    
    void runAuthoritativeLoop();
    void broadcast(MessageType type, const void* data, int size);
    
    // queue les entités pour broadcast batch
    void queueMove(Entity* entity);
    void queueRotation(Entity* entity);
    void queuePosition(Entity* entity);
    
    // envoie les batch en fin de tick
    void flushPendingBroadcasts();
    
    // broadcast granulaires (pour scale et anim, pas de batch)
    void broadcastEntityScale(Entity* entity);
    void broadcastEntityAnim(Entity* entity);
    
    // ajoute une entité avec callbacks de broadcast
    template<typename T, typename... Args>
    void addEntity(Args&&... args) {
        int id = nextEntityId++;
        auto entity = std::make_unique<T>(id, std::forward<Args>(args)...);
        entity->setPositionCallback([this](Entity* e) { queuePosition(e); });
        entity->setRotationCallback([this](Entity* e) { queueRotation(e); });
        entity->setScaleCallback([this](Entity* e) { broadcastEntityScale(e); });
        entity->setAnimCallback([this](Entity* e) { broadcastEntityAnim(e); });
        entity->setMoveCallback([this](Entity* e) { queueMove(e); });
        entities[id] = std::move(entity);
    }
};

#endif
