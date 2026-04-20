#include <gtest/gtest.h>
#include <memory>
#include <vector>
#include "../includes/game/modules/Time.hpp"
#include "../includes/net/Message.hpp"

// test 001: vérifie la valeur initiale du temps (0.75 = 18h)
TEST(TimeTest, InitialValue) {
    Time time([](MessageType, const void*, int) {});
    EXPECT_FLOAT_EQ(time.getTimeOfDay(), 0.75f);
}

// test 002: vérifie la progression du temps
TEST(TimeTest, Progression) {
    Time time([](MessageType, const void*, int) {});

    float initial = time.getTimeOfDay();
    float dt = 0.016f; // ~60fps
    constexpr float expectedSpeed = 1.0f / 150.0f;

    // fait avancer le temps de quelques ticks
    for (int i = 0; i < 10; i++) {
        time.tick(dt, true);
    }

    float after = time.getTimeOfDay();
    // le temps doit avoir avancé (TIME_SPEED = 0.008)
    EXPECT_GT(after, initial);
    // vérifie la valeur attendue: 0.75 + (10 * 0.016 * 0.008)
    float expected = initial + (10.0f * dt * expectedSpeed);
    EXPECT_NEAR(after, expected, 0.0001f);
}

// test 003: vérifie le wrapping à 1.0 (retour à 0.0)
TEST(TimeTest, WrapAround) {
    Time time([](MessageType, const void*, int) {});

    // pousse le temps au-delà de 1.0
    // avec TIME_SPEED=0.008 et dt=1.0, chaque tick avance de 0.008
    // depuis 0.75, il faut ~32 ticks de dt=1.0 pour dépasser 1.0
    for (int i = 0; i < 40; i++) {
        time.tick(1.0f, true);
    }

    float t = time.getTimeOfDay();
    // le temps doit avoir wrappé (être < 1.0)
    EXPECT_GE(t, 0.0f);
    EXPECT_LT(t, 1.0f);
}

// test 004: vérifie le broadcast réseau du temps
TEST(TimeTest, FullCycleDuration) {
    Time time([](MessageType, const void*, int) {});

    const float initial = time.getTimeOfDay();

    for (int i = 0; i < 150; i++) {
        time.tick(1.0f, true);
    }

    EXPECT_NEAR(time.getTimeOfDay(), initial, 0.0001f);
}

TEST(TimeTest, BroadcastInterval) {
    std::vector<PacketTimeUpdate> received;

    Time time([&](MessageType type, const void* data, int size) {
        if (type == MessageType::S2C_TIME_UPDATE) {
            received.push_back(*reinterpret_cast<const PacketTimeUpdate*>(data));
        }
    });

    // Le premier tick avec gameStarted=true doit déclencher un broadcast immédiat
    time.tick(0.016f, true);
    ASSERT_EQ(received.size(), 1u);

    // Ensuite il faut attendre BROADCAST_INTERVAL (10s)
    // fait avancer le temps pendant 5 secondes
    for (int i = 0; i < 300; i++) {
        time.tick(0.016f, true);
    }
    EXPECT_EQ(received.size(), 1u); // toujours 1

    // fait avancer encore 6 secondes (total 11s)
    for (int i = 0; i < 400; i++) {
        time.tick(0.016f, true);
    }
    EXPECT_EQ(received.size(), 2u); // 2ème broadcast reçu
}

// test 005: vérifie qu'aucun broadcast n'est envoyé avant l'intervalle après le premier
TEST(TimeTest, NoBroadcastBeforeInterval) {
    std::vector<PacketTimeUpdate> received;
    Time time([&](MessageType type, const void* data, int size) {
        if (type == MessageType::S2C_TIME_UPDATE) {
            received.push_back(*reinterpret_cast<const PacketTimeUpdate*>(data));
        }
    });

    time.tick(0.016f, true); // premier broadcast
    received.clear();

    // simule 5 secondes
    for (int i = 0; i < 300; i++) {
        time.tick(0.016f, true);
    }

    EXPECT_EQ(received.size(), 0u);
}


// test 006: vérifie que le temps ne change pas si la partie n'a pas commencé
TEST(TimeTest, NoChangeIfGameNotStarted) {
    int broadcastCount = 0;
    Time time([&](MessageType type, const void*, int) {
        if (type == MessageType::S2C_TIME_UPDATE) {
            broadcastCount++;
        }
    });

    for (int i = 0; i < 1000; i++) {
        time.tick(1.0f, false);
    }
    EXPECT_FLOAT_EQ(time.getTimeOfDay(), 0.75f);
    EXPECT_EQ(broadcastCount, 0);
}

