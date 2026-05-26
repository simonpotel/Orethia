#ifndef LOBBYMANAGER_HPP
#define LOBBYMANAGER_HPP

#include <vector>
#include <memory>
#include <shared_mutex>
#include <thread>
#include <queue>
#include <atomic>
#include <condition_variable>
#include <map>
#include <string>

class Server;
class Game;

class LobbyManager {
public:
    LobbyManager(Server* server);
    ~LobbyManager();

    Server* getServer() const { return server; }

    void init();
    // retourne un shared_ptr pour éviter les use-after-free pendant la recréation
    std::shared_ptr<Game> getGame(int id);
    std::shared_ptr<Game> getGameForPlayer(int clientSocket);
    
    // retourne une copie pour itération sûre
    std::vector<std::shared_ptr<Game>> getGamesCopy() const;
    
    void onGameEnd(int gameId, int winnerId);
    int createDynamicGame(int seed, int radius, int islandCount, int maxPlayers, bool isCustom = false, int aiCount = 0, int aiDifficulty = 1, const std::vector<int>& biomePercents = {}, bool isRanked = false);
    std::shared_ptr<Game> getGameByCode(const std::string& code);
    std::string getCodeForGame(int gameId);
    // Supprime un lobby dynamique (créé par code) s'il est vide
    void deleteDynamicGameIfEmpty(int gameId);

private:
    Server* server;
    std::vector<std::shared_ptr<Game>> games;
    std::map<std::string, int> lobbyCodes; // code -> gameId
    std::map<int, std::string> gameToCode; // gameId -> code
    mutable std::shared_mutex mutex;  // shared_mutex pour lectures concurrentes
    
    std::queue<int> pendingRecreations;
    std::mutex recreationMutex;
    std::condition_variable recreationCV;
    std::thread recreationThread;
    std::atomic<bool> running{true};
    
    void createGame(int id);
    void recreationLoop();
};

#endif
