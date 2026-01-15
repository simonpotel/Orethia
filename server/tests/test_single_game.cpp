#include <gtest/gtest.h>
#include <thread>
#include <chrono>
#include <vector>
#include <memory>
#include "../includes/multiplayer/Lobby.hpp"

// test de base: vérifie qu'une seule game fonctionne correctement
// avec ajout/suppression de joueurs et exécution de la game loop
TEST(SingleGameTest, BasicFunctionality) {
    // crée un lobby (qui instancie automatiquement une game avec son thread)
    auto lobby = std::make_unique<Lobby>(1, 4);
    
    // simule 3 joueurs qui rejoignent la partie
    std::vector<int> mockSockets = {1001, 1002, 1003};
    for (int socket : mockSockets) {
        bool added = lobby->addPlayer(socket);
        EXPECT_TRUE(added);
    }
    
    // vérifie que les 3 joueurs sont bien comptabilisés
    EXPECT_EQ(lobby->getPlayerCount(), 3);
    
    // laisse la game loop tourner pendant 2 secondes
    // (le thread de la game met à jour les entités à 60 FPS)
    std::this_thread::sleep_for(std::chrono::seconds(2));
    
    // retire tous les joueurs
    for (int socket : mockSockets) {
        lobby->removePlayer(socket);
    }
    
    // vérifie que le lobby est bien vide
    EXPECT_EQ(lobby->getPlayerCount(), 0);
}

// test de gestion des joueurs: vérifie qu'on ne peut pas ajouter
// deux fois le même joueur et que la suppression fonctionne
TEST(SingleGameTest, PlayerManagement) {
    auto lobby = std::make_unique<Lobby>(1);
    
    // ajoute un joueur
    EXPECT_TRUE(lobby->addPlayer(5001));
    EXPECT_EQ(lobby->getPlayerCount(), 1);
    
    // tente d'ajouter le même joueur (doit échouer)
    EXPECT_FALSE(lobby->addPlayer(5001));
    EXPECT_EQ(lobby->getPlayerCount(), 1);
    
    // retire le joueur
    lobby->removePlayer(5001);
    EXPECT_EQ(lobby->getPlayerCount(), 0);
}
