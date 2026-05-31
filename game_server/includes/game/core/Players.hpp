#ifndef PLAYERS_HPP
#define PLAYERS_HPP

#include <map>
#include <vector>
#include <memory>
#include <functional>
#include "game/core/Player.hpp"
#include "net/Message.hpp"

class Camp;

// gère la liste des joueurs connectés (ajout, suppression, attribution des camps)
class Players {
public:
    using BroadcastFunc = std::function<void(MessageType, const void*, int)>;
    
    Players(BroadcastFunc broadcast) : broadcast(broadcast) {}
    
    // gestion des connexions joueurs
    bool addPlayer(int clientSocket, int& outPlayerId);
    bool addAIPlayer(const std::string& pseudo, int& outPlayerId);
    void removePlayer(int clientSocket, int& outPlayerId, bool& outRemovedEntity, int& outEntityId);
    void rebindPlayerSocket(int oldSocket, int newSocket);
    bool hasPlayer(int clientSocket) const;
    int getPlayerId(int clientSocket) const;
    std::vector<int> getPlayerSocketsCopy() const { return clientSockets; }
    int getPlayerCount() const { return static_cast<int>(clientSockets.size()); }
    int getHumanPlayerCount() const { return static_cast<int>(clientSockets.size()); }
    int getTotalPlayerCount() const { return static_cast<int>(players.size()); }
    Player* getPlayer(int playerId) {
        auto it = players.find(playerId);
        return it != players.end() ? it->second.get() : nullptr;
    }
    const Player* getPlayer(int playerId) const {
        auto it = players.find(playerId);
        return it != players.end() ? it->second.get() : nullptr;
    }
    const std::map<int, std::unique_ptr<Player>>& getPlayers() const { return players; }
    std::vector<int> getAllPlayerIds() const;
    std::string getPseudo(int playerId) const;
    bool isAIPlayer(int playerId) const;
    
    // attribution des camps au début de partie
    void assignCampsToPlayers(std::vector<std::unique_ptr<Camp>>& camps);
    
private:
    std::vector<int> clientSockets;
    std::map<int, int> socketToPlayerId;
    std::map<int, std::unique_ptr<Player>> players;
    std::map<int, int> playerEntities;
    int nextPlayerId = 1;
    
    BroadcastFunc broadcast;
};

#endif
