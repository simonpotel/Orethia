#include "game/core/Players.hpp"
#include "game/core/Player.hpp"
#include "game/camps/Camp.hpp"
#include <algorithm>

bool Players::addPlayer(int clientSocket, int& outPlayerId) {
    auto it = std::find(clientSockets.begin(), clientSockets.end(), clientSocket);
    if (it != clientSockets.end()) {
        return false;
    }
    
    clientSockets.push_back(clientSocket);
    outPlayerId = nextPlayerId++;
    socketToPlayerId[clientSocket] = outPlayerId;
    players[outPlayerId] = std::make_unique<Player>(outPlayerId, 0);
    return true;
}

void Players::removePlayer(int clientSocket, int& outPlayerId, bool& outRemovedEntity, int& outEntityId) {
    outPlayerId = -1;
    outRemovedEntity = false;
    outEntityId = -1;
    
    auto it = std::find(clientSockets.begin(), clientSockets.end(), clientSocket);
    if (it != clientSockets.end()) {
        outPlayerId = socketToPlayerId[clientSocket];
        clientSockets.erase(it);
        socketToPlayerId.erase(clientSocket);
        players.erase(outPlayerId);
        
        if (playerEntities.find(clientSocket) != playerEntities.end()) {
            outEntityId = playerEntities[clientSocket];
            playerEntities.erase(clientSocket);
            outRemovedEntity = true;
        }
    }
}

bool Players::hasPlayer(int clientSocket) const {
    return std::find(clientSockets.begin(), clientSockets.end(), clientSocket) != clientSockets.end();
}

int Players::getPlayerId(int clientSocket) const {
    auto it = socketToPlayerId.find(clientSocket);
    return (it != socketToPlayerId.end()) ? it->second : -1;
}

void Players::assignCampsToPlayers(std::vector<std::unique_ptr<Camp>>& camps) {
    // attribue un camp à chaque joueur au début de partie
    int playerIndex = 0;
    for (auto& pair : players) {
        int playerId = pair.first;
        
        // donne 100 pièces d'or de départ
        pair.second->setGold(100);
        PacketPlayerGoldUpdate p;
        p.playerId = playerId;
        p.gold = pair.second->getGold();
        broadcast(MessageType::S2C_PLAYER_GOLD_UPDATE, &p, sizeof(p));
        
        // attribue le camp suivant à ce joueur
        if (playerIndex < (int)camps.size()) {
            camps[playerIndex]->setOwnerId(playerId);
        }
        playerIndex++;
    }
}
