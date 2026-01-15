#include "multiplayer/Lobby.hpp"
#include "game/Game.hpp"
#include <algorithm>
#include <iostream>

Lobby::Lobby(int id, int maxPlayers) 
    : id(id), maxPlayers(maxPlayers), nextPlayerId(1), gameStarted(false) {
    createGame();
}

Lobby::~Lobby() {}

void Lobby::createGame() {
    game = std::make_unique<Game>(this);
}

bool Lobby::addPlayer(int clientSocket) {
    std::lock_guard<std::mutex> lock(mutex);
    
    auto it = std::find(players.begin(), players.end(), clientSocket);
    if (it != players.end()) {
        return false;
    }
    
    if ((int)players.size() >= maxPlayers) {
        return false;
    }
    
    players.push_back(clientSocket);
    int playerId = nextPlayerId++;
    playerIds[clientSocket] = playerId;
    
    game->addPlayer(clientSocket);
    
    PacketLobbyJoined packet;
    packet.lobbyId = id;
    packet.success = true;
    packet.playerId = playerId;
    
    Message::send(clientSocket, MessageType::S2C_LOBBY_JOINED, &packet, sizeof(packet));
    
    std::cout << "Player " << playerId << " joined lobby " << id << " (" << players.size() << "/" << maxPlayers << ")" << std::endl;
    
    checkAutoStart();
    
    return true;
}

void Lobby::removePlayer(int clientSocket) {
    std::lock_guard<std::mutex> lock(mutex);
    auto it = std::remove(players.begin(), players.end(), clientSocket);
    if (it != players.end()) {
        players.erase(it, players.end());
        playerIds.erase(clientSocket);
        game->removePlayer(clientSocket);
    }
}

bool Lobby::hasPlayer(int clientSocket) const {
    std::lock_guard<std::mutex> lock(mutex);
    auto it = std::find(players.begin(), players.end(), clientSocket);
    return it != players.end();
}

int Lobby::getId() const {
    return id;
}

int Lobby::getPlayerCount() const {
    std::lock_guard<std::mutex> lock(mutex);
    return players.size();
}

int Lobby::getMaxPlayers() const {
    return maxPlayers;
}

Game& Lobby::getGame() {
    return *game;
}

int Lobby::getPlayerId(int clientSocket) const {
    std::lock_guard<std::mutex> lock(mutex);
    auto it = playerIds.find(clientSocket);
    if (it != playerIds.end()) {
        return it->second;
    }
    return -1;
}

const std::vector<int>& Lobby::getPlayers() const {
    return players;
}

bool Lobby::isGameStarted() const {
    return gameStarted;
}

void Lobby::checkAutoStart() {
    if (gameStarted) return;
    if ((int)players.size() >= maxPlayers) {
        startGame();
    }
}

void Lobby::startGame() {
    if (gameStarted) return;
    gameStarted = true;
    
    PacketGameStart packet;
    packet.dummy = 0;
    
    for (int socket : players) {
        Message::send(socket, MessageType::S2C_GAME_START, &packet, sizeof(packet));
    }
    
    game->onGameStarted();
    
    std::cout << "Game started in lobby " << id << std::endl;
}

void Lobby::onGameEnd(int winnerId) {
    std::lock_guard<std::mutex> lock(mutex);
    
    PacketGameEnd packet;
    packet.winnerId = winnerId;
    
    for (int socket : players) {
        Message::send(socket, MessageType::S2C_GAME_END, &packet, sizeof(packet));
    }
    
    std::cout << "Game ended in lobby " << id << ", winner: Player " << winnerId << std::endl;
    
    players.clear();
    playerIds.clear();
    nextPlayerId = 1;
    gameStarted = false;
    
    game->reset();
}
