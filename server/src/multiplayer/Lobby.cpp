#include "../../includes/multiplayer/Lobby.hpp"

Lobby::Lobby(int id) : id(id) {}

Lobby::~Lobby() {}

bool Lobby::addPlayer(int clientSocket) {
    std::lock_guard<std::mutex> lock(mutex);
    // on regarde si le client est déjà dedans
    auto it = std::find(players.begin(), players.end(), clientSocket);
    if (it != players.end()) {
        return false;
    }
    players.push_back(clientSocket);
    return true;
}

void Lobby::removePlayer(int clientSocket) {
    std::lock_guard<std::mutex> lock(mutex);
    auto it = std::remove(players.begin(), players.end(), clientSocket);
    if (it != players.end()) {
        players.erase(it, players.end());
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
