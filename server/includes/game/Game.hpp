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
    
    // appelée par le timer global du serveur
    void onTick();

private:
    Lobby* lobby;
    EntityMap entities;
    std::vector<int> clients;
    std::map<int, int> playerEntities; // socket -> entityId
    
    std::recursive_mutex mutex;
    int nextEntityId;
    
    void broadcast(MessageType type, const void* data, int size);
    void broadcastEntityUpdate(Entity* entity);
    
    // helper pour ajouter une entité avec un ID auto-incrémenté
    template<typename T, typename... Args>
    void addEntity(Args&&... args) {
        int id = nextEntityId++;
        auto entity = std::make_unique<T>(id, std::forward<Args>(args)...);
        // configure le callback pour broadcaster automatiquement
        entity->setUpdateCallback([this](Entity* e) { broadcastEntityUpdate(e); });
        entities[id] = std::move(entity);
    }
};

#endif

