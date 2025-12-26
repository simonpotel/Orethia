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
    
    std::recursive_mutex mutex;
    int nextEntityId;
    
    void broadcast(MessageType type, const void* data, int size);
    
    // helper pour ajouter une entité avec un ID auto-incrémenté
    template<typename T, typename... Args>
    void addEntity(Args&&... args) {
        int id = nextEntityId++;
        entities[id] = std::make_unique<T>(id, std::forward<Args>(args)...);
    }
};

#endif
