#include <gtest/gtest.h>
#include <memory>
#include "../includes/game/core/Game.hpp"
#include "../includes/multiplayer/LobbyManager.hpp"
#include "TestUtils.hpp"

// test 001: vérifie la création et l'état initial d'une entité statique
TEST(EntityTest, StaticCreation) {
    LobbyManager manager(nullptr);
    manager.init();
    auto game = manager.getGame(0);
    ASSERT_NE(game, nullptr);

    auto entity = game->createStaticEntity(
        10.0f, 0.0f, 20.0f,   // position
        0.0f, 1.57f, 0.0f,     // rotation
        2.0f, 0, "Characters/Archer.glb");

    ASSERT_NE(entity, nullptr);
    EntityState s = entity->getState();

    EXPECT_FLOAT_EQ(s.x, 10.0f);
    EXPECT_FLOAT_EQ(s.y, 0.0f);
    EXPECT_FLOAT_EQ(s.z, 20.0f);
    EXPECT_FLOAT_EQ(s.rotY, 1.57f);
    EXPECT_FLOAT_EQ(s.scale, 2.0f);
    EXPECT_EQ(s.animId, 0);
    EXPECT_STREQ(s.modelPath, "Characters/Archer.glb");
}

// test 002: vérifie les setters de position et rotation
TEST(EntityTest, SetPositionAndRotation) {
    LobbyManager manager(nullptr);
    manager.init();
    auto game = manager.getGame(0);
    ASSERT_NE(game, nullptr);

    auto entity = game->createStaticEntity(0, 0, 0, 0, 0, 0, 1.0f, 0, "Characters/Healer.glb");

    entity->setPosition(100.0f, 5.0f, -50.0f);
    EntityState s = entity->getState();
    EXPECT_FLOAT_EQ(s.x, 100.0f);
    EXPECT_FLOAT_EQ(s.y, 5.0f);
    EXPECT_FLOAT_EQ(s.z, -50.0f);

    entity->setRotation(0.5f, 1.0f, 0.0f);
    s = entity->getState();
    EXPECT_FLOAT_EQ(s.rotX, 0.5f);
    EXPECT_FLOAT_EQ(s.rotY, 1.0f);
    EXPECT_FLOAT_EQ(s.rotZ, 0.0f);
}

// test 004: vérifie le changement d'animation et le broadcast réseau
TEST(EntityTest, AnimChangeAndBroadcast) {
    LobbyManager manager(nullptr);
    manager.init();
    auto game = manager.getGame(0);
    ASSERT_NE(game, nullptr);

    TestNetworkClient client;
    client.connectTo(game);

    auto entity = game->createStaticEntity(0, 0, 0, 0, 0, 0, 1.0f, 0, "Characters/Viking.glb");
    client.drain();

    // change l'animation
    entity->setAnimId(3);
    EXPECT_EQ(entity->getState().animId, 3);

    // vérifie le broadcast S2C_ENTITY_UPDATE
    std::vector<uint8_t> payload;
    ASSERT_TRUE(client.waitForPacket(MessageType::S2C_ENTITY_UPDATE, payload));

    PacketEntityUpdate* p = reinterpret_cast<PacketEntityUpdate*>(
        payload.data() + sizeof(MessageHeader));
    EXPECT_EQ(p->state.animId, 3);
    EXPECT_EQ(p->state.id, entity->getId());
}

// test 005: vérifie le scale et la collision
TEST(EntityTest, ScaleAndCollision) {
    LobbyManager manager(nullptr);
    manager.init();
    auto game = manager.getGame(0);
    ASSERT_NE(game, nullptr);

    auto entity = game->createStaticEntity(0, 0, 0, 0, 0, 0, 3.0f, 0, "Characters/Viking.glb");

    EXPECT_FLOAT_EQ(entity->getState().scale, 3.0f);

    // par défaut les entités statiques n'ont pas de collision
    entity->setCollision(true);
    EXPECT_TRUE(entity->getState().collision);

    entity->setCollision(false);
    EXPECT_FALSE(entity->getState().collision);
}

TEST(EntityTest, MovementStopsAtDestinationWhenTickWouldOvershoot) {
    LobbyManager manager(nullptr);
    manager.init();
    auto game = manager.getGame(0);
    ASSERT_NE(game, nullptr);

    auto entity = game->createStaticEntity(0, 0, 0, 0, 0, 0, 1.0f, 0, "Characters/Viking.glb");
    ASSERT_NE(entity, nullptr);

    entity->moveTo(1.0f, 0.0f, 10.0f, 2, 7);
    entity->onTick(1.0f);

    EntityState s = entity->getState();
    EXPECT_FLOAT_EQ(s.x, 1.0f);
    EXPECT_FLOAT_EQ(s.y, 0.0f);
    EXPECT_FLOAT_EQ(s.z, 0.0f);
    EXPECT_FLOAT_EQ(s.velX, 0.0f);
    EXPECT_FLOAT_EQ(s.velY, 0.0f);
    EXPECT_FLOAT_EQ(s.velZ, 0.0f);
    EXPECT_EQ(s.animId, 7);
}
