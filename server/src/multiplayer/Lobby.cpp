#include "../../includes/multiplayer/Lobby.hpp"
#include "../../includes/game/Game.hpp"
#include <algorithm>

Lobby::Lobby(int id) : id(id) {
    game = std::make_unique<Game>(this);
}

Lobby::~Lobby() {}

bool Lobby::addPlayer(int clientSocket) {
    std::lock_guard<std::mutex> lock(mutex);
    auto it = std::find(players.begin(), players.end(), clientSocket);
    if (it != players.end()) {
        return false;
    }
    players.push_back(clientSocket);
    
    int playerId = game->addPlayer(clientSocket);
    
    PacketLobbyJoined packet;
    packet.lobbyId = id;
    packet.success = true;
    packet.playerId = playerId;
    
    Message::send(clientSocket, MessageType::S2C_LOBBY_JOINED, &packet, sizeof(packet));
    
    return true;
}

void Lobby::removePlayer(int clientSocket) {
    std::lock_guard<std::mutex> lock(mutex);
    auto it = std::remove(players.begin(), players.end(), clientSocket);
    if (it != players.end()) {
        players.erase(it, players.end());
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

void Lobby::onTick() {
    game->onTick();
}

Game& Lobby::getGame() {
    return *game;
}

