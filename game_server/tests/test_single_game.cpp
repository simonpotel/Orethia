#include <gtest/gtest.h>
#include <thread>
#include <chrono>
#include <vector>
#include <memory>
#include "../includes/multiplayer/LobbyManager.hpp"
#include "../includes/game/core/Game.hpp"

// test de base: vérifie qu'une seule game fonctionne correctement
TEST(SingleGameTest, BasicFunctionality) {
    LobbyManager manager(nullptr);
    manager.init();
    
    auto game = manager.getGame(0);
    ASSERT_NE(game, nullptr);
    
    // simule 2 joueurs qui rejoignent la partie (le max par défaut)
    std::vector<int> mockSockets = {1001, 1002};
    for (int socket : mockSockets) {
        bool added = game->addPlayer(socket);
        EXPECT_TRUE(added);
    }
    
    // vérifie que les 2 joueurs sont bien comptabilisés
    EXPECT_EQ(game->getPlayerCount(), 2);
    
    // laisse la game loop tourner pendant 1 seconde
    std::this_thread::sleep_for(std::chrono::seconds(1));
    
    // retire tous les joueurs
    for (int socket : mockSockets) {
        game->removePlayer(socket);
    }
    
    // vérifie que la game est bien vide
    EXPECT_EQ(game->getPlayerCount(), 0);
}

// test de gestion des joueurs
TEST(SingleGameTest, PlayerManagement) {
    LobbyManager manager(nullptr);
    manager.init();
    
    auto game = manager.getGame(0);
    ASSERT_NE(game, nullptr);
    
    // ajoute un joueur
    EXPECT_TRUE(game->addPlayer(5001));
    EXPECT_EQ(game->getPlayerCount(), 1);
    
    // tente d'ajouter le même joueur (doit échouer)
    EXPECT_FALSE(game->addPlayer(5001));
    EXPECT_EQ(game->getPlayerCount(), 1);
    
    // retire le joueur
    game->removePlayer(5001);
    EXPECT_EQ(game->getPlayerCount(), 0);
}
