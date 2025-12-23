#ifndef GAME_HPP
#define GAME_HPP

#include <map>
#include <mutex>
#include <vector>
#include <memory>
#include "../net/Message.hpp"
#include "../entities/Entities.hpp"

class Lobby;

class Game {
public:
    Game(Lobby* lobby);
    ~Game();

    int addPlayer(int clientSocket);
    void removePlayer(int clientSocket);

private:
    Lobby* lobby;
    EntityMap entities;
    std::vector<int> clients;
    std::map<int, int> playerEntities; // socket -> entityId
    
    std::mutex mutex;
    int nextEntityId;

    void addStaticEntity(EntityType type, float x, float y, float z, float rotY, int animId);
    void broadcast(MessageType type, const void* data, int size);
};

#endif
