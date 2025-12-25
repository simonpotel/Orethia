#include "../../includes/multiplayer/LobbyManager.hpp"

LobbyManager::LobbyManager() {}

LobbyManager::~LobbyManager() {}

void LobbyManager::init() {
    // on crée 4 lobbies pour tester les 4 saisons
    for (int i = 1; i <= 4; ++i) {
        lobbies.push_back(std::make_unique<Lobby>(i));
    }
}

Lobby* LobbyManager::getLobby(int id) {
    for (const auto& lobby : lobbies) {
        if (lobby->getId() == id) {
            return lobby.get();
        }
    }
    return nullptr;
}

Lobby* LobbyManager::getLobbyForPlayer(int clientSocket) {
    for (const auto& lobby : lobbies) {
        if (lobby->hasPlayer(clientSocket)) {
            return lobby.get();
        }
    }
    return nullptr;
}

const std::vector<std::unique_ptr<Lobby>>& LobbyManager::getLobbies() const {
    return lobbies;
}
