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
    void onChatReceive(int clientSocket, const char* message);

private:
    Lobby* lobby;
    EntityMap entities;
    std::vector<int> clients;
    std::vector<ChatMessageData> chatHistory;
    std::map<int, int> playerEntities;
    std::recursive_mutex mutex;
    int nextEntityId;
    std::thread gameLoopThread;
    std::atomic<bool> isRunning;
    
    // queues pour batch les callbacks
    std::set<int> pendingMoves;
    int tickCounter = 0;
    static constexpr int BROADCAST_INTERVAL = 15; // envoie tous les N ticks
    
    void runAuthoritativeLoop();
    void broadcast(MessageType type, const void* data, int size);
    
    void queueMove(Entity* entity);
    
    void flushPendingBroadcasts();
    
    template<typename T, typename... Args>
    void addEntity(Args&&... args) {
        int id = nextEntityId++;
        auto entity = std::make_unique<T>(id, std::forward<Args>(args)...);
        entity->setOnMove([this](Entity* e) { queueMove(e); });
        entities[id] = std::move(entity);
    }
};

#endif
