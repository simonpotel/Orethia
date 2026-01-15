#ifndef LOBBY_HPP
#define LOBBY_HPP

#include <vector>
#include <mutex>
#include <memory>
#include <map>
#include "net/Message.hpp"

class Game;

class Lobby {
public:
    explicit Lobby(int id, int maxPlayers = 2);
    ~Lobby();

    bool addPlayer(int clientSocket);
    void removePlayer(int clientSocket);
    bool hasPlayer(int clientSocket) const;
    int getId() const;
    int getPlayerCount() const;
    int getMaxPlayers() const;
    
    Game& getGame();
    
    void onGameEnd(int winnerId);
    void startGame();
    bool isGameStarted() const;
    const std::vector<int>& getPlayers() const;
    int getPlayerId(int clientSocket) const;

private:
    int id;
    int maxPlayers;
    int nextPlayerId;
    bool gameStarted;
    std::vector<int> players;
    std::map<int, int> playerIds;
    mutable std::mutex mutex;
    std::unique_ptr<Game> game;
    
    void createGame();
    void checkAutoStart();
};

#endif
