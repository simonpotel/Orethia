#include "multiplayer/LobbyManager.hpp"
#include "game/core/Game.hpp"
#include <algorithm>

LobbyManager::LobbyManager() {
    recreationThread = std::thread(&LobbyManager::recreationLoop, this);
}

LobbyManager::~LobbyManager() {
    running = false;
    recreationCV.notify_all();
    if (recreationThread.joinable()) {
        recreationThread.join();
    }
}

void LobbyManager::init() {
    createGame(0, WorldType::DEFAULT);
    createGame(1, WorldType::DEFAULT);
    createGame(2, WorldType::HEX);
}

void LobbyManager::recreationLoop() {
    while (running) {
        int gameId = -1;
        {
            std::unique_lock<std::mutex> lock(recreationMutex);
            recreationCV.wait(lock, [this] { 
                return !pendingRecreations.empty() || !running; 
            });
            
            if (!running) break;
            
            if (!pendingRecreations.empty()) {
                gameId = pendingRecreations.front();
                pendingRecreations.pop();
            }
        }
        
        if (gameId != -1) {
            std::this_thread::sleep_for(std::chrono::milliseconds(100));
            createGame(gameId);
        }
    }
}

void LobbyManager::createGame(int id, WorldType worldType) {
    std::unique_lock<std::shared_mutex> lock(mutex);  // lock exclusif pour écriture
    
    auto it = std::remove_if(games.begin(), games.end(), 
        [id](const std::shared_ptr<Game>& g) { return g->getId() == id; });
    
    if (it != games.end()) {
        games.erase(it, games.end());
    }
    
    games.push_back(std::make_shared<Game>(this, id, worldType));
}

std::shared_ptr<Game> LobbyManager::getGame(int id) {
    std::shared_lock<std::shared_mutex> lock(mutex);  // lock partagé pour lecture
    for (const auto& game : games) {
        if (game->getId() == id) {
            return game;
        }
    }
    return nullptr;
}

std::shared_ptr<Game> LobbyManager::getGameForPlayer(int clientSocket) {
    std::shared_lock<std::shared_mutex> lock(mutex);  // lock partagé pour lecture
    for (const auto& game : games) {
        if (game->hasPlayer(clientSocket)) {
            return game;
        }
    }
    return nullptr;
}

std::vector<std::shared_ptr<Game>> LobbyManager::getGamesCopy() const {
    std::shared_lock<std::shared_mutex> lock(mutex);  // lock partagé pour lecture
    return games;  // retourne une copie du vecteur
}

void LobbyManager::onGameEnd(int gameId, int winnerId) {
    {
        // on ajoute l'id de la partie à la file de recréation
        // le thread recreationLoop s'occupera de la détruire et d'en créer une nouvelle
        std::lock_guard<std::mutex> lock(recreationMutex);
        pendingRecreations.push(gameId);
    }
    recreationCV.notify_one();
}

