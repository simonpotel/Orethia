#ifndef LOBBYMANAGER_HPP
#define LOBBYMANAGER_HPP

#include <vector>
#include <memory>
#include <shared_mutex>
#include <thread>
#include <queue>
#include <atomic>
#include <condition_variable>
#include "game/core/Game.hpp"

class LobbyManager {
public:
    LobbyManager();
    ~LobbyManager();

    void init();
    // retourne un shared_ptr pour éviter les use-after-free pendant la recréation
    std::shared_ptr<Game> getGame(int id);
    std::shared_ptr<Game> getGameForPlayer(int clientSocket);
    
    // retourne une copie pour itération sûre
    std::vector<std::shared_ptr<Game>> getGamesCopy() const;
    
    void onGameEnd(int gameId, int winnerId);

private:
    std::vector<std::shared_ptr<Game>> games;
    mutable std::shared_mutex mutex;  // shared_mutex pour lectures concurrentes
    
    std::queue<int> pendingRecreations;
    std::mutex recreationMutex;
    std::condition_variable recreationCV;
    std::thread recreationThread;
    std::atomic<bool> running{true};
    
    void createGame(int id, WorldType worldType = WorldType::DEFAULT);
    void recreationLoop();
};

#endif
