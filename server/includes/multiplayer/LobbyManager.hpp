#ifndef LOBBYMANAGER_HPP
#define LOBBYMANAGER_HPP

#include <vector>
#include <memory>
#include <mutex>
#include <thread>
#include <queue>
#include <atomic>
#include <condition_variable>

class Game;

class LobbyManager {
public:
    LobbyManager();
    ~LobbyManager();

    void init();
    Game* getGame(int id);
    Game* getGameForPlayer(int clientSocket);
    const std::vector<std::unique_ptr<Game>>& getGames() const;
    
    void onGameEnd(int gameId, int winnerId);

private:
    std::vector<std::unique_ptr<Game>> games;
    mutable std::mutex mutex;
    
    std::queue<int> pendingRecreations;
    std::mutex recreationMutex;
    std::condition_variable recreationCV;
    std::thread recreationThread;
    std::atomic<bool> running{true};
    
    void createGame(int id);
    void recreationLoop();
};

#endif
