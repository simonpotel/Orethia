#ifndef LOBBY_HPP
#define LOBBY_HPP

#include <vector>
#include <algorithm>
#include <mutex>

// classe représentant un lobby de jeu
class Lobby {
public:
    explicit Lobby(int id);
    ~Lobby();

    // ajoute un joueur au lobby
    bool addPlayer(int clientSocket);
    // retire un joueur du lobby
    void removePlayer(int clientSocket);
    // vérifie si un joueur est dans le lobby
    bool hasPlayer(int clientSocket) const;
    // récupère l'id du lobby
    int getId() const;
    // récupère le nombre de joueurs
    int getPlayerCount() const;

private:
    int id;
    std::vector<int> players;
    mutable std::mutex mutex;
};

#endif
