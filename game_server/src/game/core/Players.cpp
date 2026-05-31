#include "game/core/Players.hpp"
#include "game/core/Player.hpp"
#include "game/camps/Camp.hpp"
#include <algorithm>
#include <iostream>

bool Players::addPlayer(int clientSocket, int& outPlayerId) {
    auto it = std::find(clientSockets.begin(), clientSockets.end(), clientSocket);
    if (it != clientSockets.end()) {
        return false;
    }
    
    clientSockets.push_back(clientSocket);
    outPlayerId = nextPlayerId++;
    socketToPlayerId[clientSocket] = outPlayerId;
    players[outPlayerId] = std::make_unique<Player>(outPlayerId, 0, "Player " + std::to_string(outPlayerId), false);
    std::cout << "[DEBUG] Added player " << outPlayerId << " for socket " << clientSocket << ". Total players: " << players.size() << std::endl;
    return true;
}

bool Players::addAIPlayer(const std::string& pseudo, int& outPlayerId) {
    outPlayerId = nextPlayerId++;
    players[outPlayerId] = std::make_unique<Player>(outPlayerId, 0, pseudo, true);
    std::cout << "[DEBUG] Added AI player " << outPlayerId << " (" << pseudo << "). Total players: " << players.size() << std::endl;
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

void Players::rebindPlayerSocket(int oldSocket, int newSocket) {
    auto it = std::find(clientSockets.begin(), clientSockets.end(), oldSocket);
    if (it != clientSockets.end()) {
        *it = newSocket;
    } else {
        clientSockets.push_back(newSocket);
    }
    
    auto pit = socketToPlayerId.find(oldSocket);
    if (pit != socketToPlayerId.end()) {
        int playerId = pit->second;
        socketToPlayerId.erase(pit);
        socketToPlayerId[newSocket] = playerId;
    }
    
    auto eit = playerEntities.find(oldSocket);
    if (eit != playerEntities.end()) {
        int entityId = eit->second;
        playerEntities.erase(eit);
        playerEntities[newSocket] = entityId;
    }
}

bool Players::hasPlayer(int clientSocket) const {
    return std::find(clientSockets.begin(), clientSockets.end(), clientSocket) != clientSockets.end();
}

int Players::getPlayerId(int clientSocket) const {
    auto it = socketToPlayerId.find(clientSocket);
    return (it != socketToPlayerId.end()) ? it->second : -1;
}

std::vector<int> Players::getAllPlayerIds() const {
    std::vector<int> ids;
    ids.reserve(players.size());
    for (const auto& pair : players) {
        ids.push_back(pair.first);
    }
    return ids;
}

std::string Players::getPseudo(int playerId) const {
    const Player* player = getPlayer(playerId);
    return player ? player->getPseudo() : "";
}

bool Players::isAIPlayer(int playerId) const {
    const Player* player = getPlayer(playerId);
    return player ? player->isAI() : false;
}

void Players::assignCampsToPlayers(std::vector<std::unique_ptr<Camp>>& camps) {
    // attribue un camp à chaque joueur au début de partie
    std::cout << "[DEBUG] Assigning camps to " << players.size() << " players. Total camps: " << camps.size() << std::endl;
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
            std::cout << "[DEBUG] Assigning camp " << camps[playerIndex]->getCampId() << " to player " << playerId << " (index " << playerIndex << ")" << std::endl;
            camps[playerIndex]->setOwnerId(playerId);
        } else {
            std::cout << "[DEBUG] WARNING: Not enough camps to assign to player " << playerId << std::endl;
        }
        playerIndex++;
    }
}
