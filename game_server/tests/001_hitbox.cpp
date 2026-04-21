#include <gtest/gtest.h>
#include <memory>
#include "../includes/game/core/Game.hpp"
#include "../includes/game/entities/troops/Archer.hpp"
#include "../includes/game/entities/vehicles/SailShip.hpp"
#include "../includes/game/collision/HitboxData.hpp"
#include "../includes/multiplayer/LobbyManager.hpp"
#include "TestUtils.hpp"

// test 001: vérifie la création d'entité et le changement de hitbox
TEST(HitboxTest, ArcherCreationAndAnimChange) {
    // initialisation de la game
    LobbyManager manager(nullptr);
    manager.init();
    auto game = manager.getGame(0);
    ASSERT_NE(game, nullptr);

    // création d'un archer (id=1)
    // l'échelle par défaut pour une troupe est 6.4f dans Troop.hpp
    Archer archer(1, 10.0f, 0.0f, 10.0f);
    const float scale = 6.4f;

    // vérifie que la collision est activée
    EXPECT_TRUE(archer.getState().collision);

    // récupère les vraies valeurs depuis la base pour comparer
    const auto& hbBase = getHitbox("Characters/Archer.glb", 0);

    // vérifie les dimensions initiales scalées
    EXPECT_NEAR(archer.getState().bbHalfX, hbBase.halfX * scale, 0.001f);
    EXPECT_NEAR(archer.getState().bbHalfY, hbBase.halfY * scale, 0.001f);
    EXPECT_NEAR(archer.getState().bbHalfZ, hbBase.halfZ * scale, 0.001f);

    // change l'animation (ex: index 1)
    archer.setAnimId(1);
    EXPECT_EQ(archer.getState().animId, 1);
    
    // vérifie avec un autre modèle (Viking) pour confirmer que les valeurs changent
    float vScale = 1.0f;
    auto viking = game->createStaticEntity(0, 0, 0, 0, 0, 0, vScale, 2, "Characters/Viking.glb");
    
    // récupère les valeurs attendues pour Viking index 2
    const auto& hbV2 = getHitbox("Characters/Viking.glb", 2);
    EXPECT_NEAR(viking->getState().bbHalfX, hbV2.halfX, 0.001f);
    EXPECT_NEAR(viking->getState().bbHalfY, hbV2.halfY, 0.001f);
    EXPECT_NEAR(viking->getState().bbHalfZ, hbV2.halfZ, 0.001f);

    // passage à l'animation 0
    viking->setAnimId(0);
    const auto& hbV0 = getHitbox("Characters/Viking.glb", 0);
    EXPECT_NEAR(viking->getState().bbHalfX, hbV0.halfX, 0.001f);
    EXPECT_NEAR(viking->getState().bbHalfY, hbV0.halfY, 0.001f);
    EXPECT_NEAR(viking->getState().bbHalfZ, hbV0.halfZ, 0.001f);
}


// test 002: vérifie que le serveur envoie bien un paquet de mise à jour quand la hitbox change
TEST(HitboxTest, BroadcastOnAnimChange) {
    // initialisation de la game
    LobbyManager manager(nullptr);
    manager.init();
    auto game = manager.getGame(0);
    ASSERT_NE(game, nullptr);

    // utilise l'utilitaire de test pour simuler un client
    TestNetworkClient client;
    client.connectTo(game);

    // crée un viking (index 2: idle)
    auto viking = game->createStaticEntity(0, 0, 0, 0, 0, 0, 1.0f, 2, "Characters/Viking.glb");
    
    // vide les messages de création
    client.drain();

    // change l'animation (index 0: die) -> déclenche l'envoi d'un S2C_ENTITY_UPDATE
    viking->setAnimId(0);

    // attend le paquet d'update
    std::vector<uint8_t> payload;
    ASSERT_TRUE(client.waitForPacket(MessageType::S2C_ENTITY_UPDATE, payload));
    
    // vérification du contenu du paquet
    PacketEntityUpdate* p = reinterpret_cast<PacketEntityUpdate*>(payload.data() + sizeof(MessageHeader));
    const auto& expectedHb = getHitbox("Characters/Viking.glb", 0);
    
    EXPECT_NEAR(p->state.bbHalfX, expectedHb.halfX, 0.001f);
    EXPECT_NEAR(p->state.bbHalfY, expectedHb.halfY, 0.001f);
    EXPECT_NEAR(p->state.bbHalfZ, expectedHb.halfZ, 0.001f);
}

// test 003: vérifie que les bateaux utilisent bien les hitboxes générées
TEST(HitboxTest, SailShipBoatHitboxesLoaded) {
    const std::vector<std::string> boatModels = {
        "destroyer_boat.glb",
        "frigates_boat.glb",
        "transports_boat.glb"
    };

    for (const auto& model : boatModels) {
        SailShip boat(1, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 0.0f, 1.0f, -1, model);

        EXPECT_TRUE(boat.getState().collision) << "collision should be enabled for " << model;

        const auto& hb = getHitbox(model, 0);
        EXPECT_NEAR(boat.getState().bbHalfX, hb.halfX, 0.001f) << model;
        EXPECT_NEAR(boat.getState().bbHalfY, hb.halfY, 0.001f) << model;
        EXPECT_NEAR(boat.getState().bbHalfZ, hb.halfZ, 0.001f) << model;

        EXPECT_GT(boat.getState().bbHalfX, 0.0f) << model;
        EXPECT_GT(boat.getState().bbHalfY, 0.0f) << model;
        EXPECT_GT(boat.getState().bbHalfZ, 0.0f) << model;
    }
}
