#ifndef LOBBY_HPP
#define LOBBY_HPP

#include <vector>
#include <mutex>
#include <memory>

// classe Lobby pour gérer un lobby (les joueurs, le jeu, ..)
class Lobby {
public:
    explicit Lobby(int id);
    ~Lobby();

    bool addPlayer(int clientSocket); // ajoute un joueur au lobby
    void removePlayer(int clientSocket); // retire un joueur du lobby
    bool hasPlayer(int clientSocket) const;
    int getId() const; // récupère l'id du lobby
    int getPlayerCount() const; // récupère le nombre de joueurs dans le lobby
    void onTick(); // appelée par le timer global

    class Game& getGame(); // récupère le jeu associé au lobby

private:
    int id;
    std::vector<int> players;
    mutable std::mutex mutex;
    std::unique_ptr<class Game> game;
};

#endif
