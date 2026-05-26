#ifndef NETWORK_HPP
#define NETWORK_HPP

#include <set>
#include <vector>
#include <map>
#include <memory>
#include "net/Message.hpp"

class Entity;
class Camp;
struct Region;

// gère l'envoi de messages réseau à tous les clients (broadcast)
class Network {
public:
    Network(std::vector<int>& clientSockets) : clientSockets(clientSockets) {}
    
    void broadcast(MessageType type, const void* data, int size);
    void queueMove(Entity* entity);
    void flushPendingMoves(const std::map<int, std::unique_ptr<Entity>>& entities);
    void sendInitialState(int clientSocket, const std::map<int, std::unique_ptr<Entity>>& entities, 
                          const std::vector<ChatMessageData>& chatHistory, 
                          const std::map<int, PacketVRPosition>& vrPlayers);
    void sendCampEntity(int clientSocket, const Camp& camp);
    void sendCampEntities(int clientSocket, const std::vector<std::unique_ptr<Camp>>& camps);
    // envoie la liste statique des regions (1x au join) avec leurs camps rattachés
    void sendRegions(int clientSocket, const std::vector<Region>& regions);
    
    void incrementTickCounter() { tickCounter++; }
    bool shouldBroadcast() const { return tickCounter >= BROADCAST_INTERVAL; }
    void resetTickCounter() { tickCounter = 0; }
    
private:
    std::vector<int>& clientSockets;
    std::set<int> pendingMoves;
    int tickCounter = 0;
    static constexpr int BROADCAST_INTERVAL = 15;
};

#endif
