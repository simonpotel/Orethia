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
#include "game/EntityContainer.hpp"
#include "game/layers/Ground.hpp"
#include "game/layers/Assets.hpp"
#include "game/layers/Characters.hpp"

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
    
    // layers d'entités
    GroundLayer ground;
    AssetsLayer assets;
    CharactersLayer characters;
    
    // queues pour batch les callbacks
    std::set<int> pendingMoves;
    int tickCounter = 0;
    static constexpr int BROADCAST_INTERVAL = 15; // envoie tous les N ticks
    
    void runAuthoritativeLoop();
    void broadcast(MessageType type, const void* data, int size);
    
    void queueMove(Entity* entity);
    
    void flushPendingBroadcasts();
};

#endif
