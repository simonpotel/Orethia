#ifndef GAME_HPP
#define GAME_HPP

#include <map>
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
    
    // appelée par la boucle de jeu autoritaire
    void onTick(float deltaTime);

private:
    Lobby* lobby;
    EntityMap entities;
    std::vector<int> clients;
    std::map<int, int> playerEntities; // socket -> entityId
    
    std::recursive_mutex mutex;
    int nextEntityId;
    
    // timer pour la synchronisation périodique
    float syncTimer = 0.0f;
    
    // thread et flag pour la boucle de jeu autoritaire
    std::thread gameLoopThread;
    std::atomic<bool> isRunning;
    
    // point d'entrée du thread
    void runAuthoritativeLoop();
    // gère la logique de jeu (ex: mouvement des entités)
    void updateAuthoritativeSystems(float deltaTime);
    
    void broadcast(MessageType type, const void* data, int size);
    
    // méthodes de broadcast granulaires (appelées par les callbacks d'entité)
    void broadcastEntityPosition(Entity* entity);
    void broadcastEntityRotation(Entity* entity);
    void broadcastEntityScale(Entity* entity);
    void broadcastEntityAnim(Entity* entity);
    void broadcastEntityMove(Entity* entity);
    
    // helper pour ajouter une entité avec un ID auto-incrémenté
    template<typename T, typename... Args>
    void addEntity(Args&&... args) {
        int id = nextEntityId++;
        auto entity = std::make_unique<T>(id, std::forward<Args>(args)...);
        // configure les callbacks granulaires pour broadcaster automatiquement
        entity->setPositionCallback([this](Entity* e) { broadcastEntityPosition(e); });
        entity->setRotationCallback([this](Entity* e) { broadcastEntityRotation(e); });
        entity->setScaleCallback([this](Entity* e) { broadcastEntityScale(e); });
        entity->setAnimCallback([this](Entity* e) { broadcastEntityAnim(e); });
        entity->setMoveCallback([this](Entity* e) { broadcastEntityMove(e); });
        entities[id] = std::move(entity);
    }
};
#endif

