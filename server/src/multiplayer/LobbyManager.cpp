#include "multiplayer/LobbyManager.hpp"
#include "game/Game.hpp"
#include <iostream>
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
    createGame(0);
    createGame(1);
    createGame(2);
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

void LobbyManager::createGame(int id) {
    std::lock_guard<std::mutex> lock(mutex);
    
    auto it = std::remove_if(games.begin(), games.end(), 
        [id](const std::unique_ptr<Game>& g) { return g->getId() == id; });
    
    if (it != games.end()) {
        games.erase(it, games.end());
        std::cout << "Game " << id << " destroyed" << std::endl;
    }
    
    games.push_back(std::make_unique<Game>(this, id));
    std::cout << "Game " << id << " created" << std::endl;
}

Game* LobbyManager::getGame(int id) {
    std::lock_guard<std::mutex> lock(mutex);
    for (const auto& game : games) {
        if (game->getId() == id) {
            return game.get();
        }
    }
    return nullptr;
}

Game* LobbyManager::getGameForPlayer(int clientSocket) {
    std::lock_guard<std::mutex> lock(mutex);
    for (const auto& game : games) {
        if (game->hasPlayer(clientSocket)) {
            return game.get();
        }
    }
    return nullptr;
}

const std::vector<std::unique_ptr<Game>>& LobbyManager::getGames() const {
    return games;
}

void LobbyManager::onGameEnd(int gameId, int winnerId) {
    std::cout << "Game " << gameId << " ended, winner: Player " << winnerId << std::endl;
    
    {
        std::lock_guard<std::mutex> lock(recreationMutex);
        pendingRecreations.push(gameId);
    }
    recreationCV.notify_one();
}
