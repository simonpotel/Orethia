#ifndef LOBBYMANAGER_HPP
#define LOBBYMANAGER_HPP

#include <vector>
#include <memory>
#include "Lobby.hpp"

// gestionnaire des lobbies du serveur
class LobbyManager {
public:
    LobbyManager();
    ~LobbyManager();

    // initialise le manager avec les lobbies par défaut
    void init();
    // récupère un lobby par son id
    Lobby* getLobby(int id);
    // trouve le lobby d'un joueur
    Lobby* getLobbyForPlayer(int clientSocket);
    // liste tous les lobbies
    const std::vector<std::unique_ptr<Lobby>>& getLobbies() const;
    // appelée par le timer global du serveur
    void onTick();

private:
    std::vector<std::unique_ptr<Lobby>> lobbies;
};

#endif

