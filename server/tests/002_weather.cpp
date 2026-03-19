#include <gtest/gtest.h>
#include <memory>
#include <vector>
#include "../includes/game/modules/Weather.hpp"
#include "../includes/net/Message.hpp"
#include "TestUtils.hpp"

// test 001: vérifie le cycle météo (soleil -> pluie -> neige -> soleil)
TEST(WeatherTest, CycleStates) {
    // stocke les broadcasts reçus
    std::vector<PacketWeatherChange> received;

    Weather weather([&](MessageType type, const void* data, int size) {
        if (type == MessageType::S2C_WEATHER_CHANGE) {
            received.push_back(*reinterpret_cast<const PacketWeatherChange*>(data));
        }
    });

    // la météo commence à 0 (soleil)
    EXPECT_EQ(weather.getCurrentWeather(), 0);

    // simule 2000 ticks -> passage à pluie
    for (int i = 0; i < 2000; i++) {
        weather.tick();
    }
    EXPECT_EQ(weather.getCurrentWeather(), 1); // pluie
    ASSERT_EQ(received.size(), 1u);
    EXPECT_EQ(received.back().weatherId, 1);

    // simule 2000 ticks de plus -> passage à neige
    for (int i = 0; i < 2000; i++) {
        weather.tick();
    }
    EXPECT_EQ(weather.getCurrentWeather(), 2); // neige
    ASSERT_EQ(received.size(), 2u);
    EXPECT_EQ(received.back().weatherId, 2);

    // simule 2000 ticks de plus -> retour à soleil
    for (int i = 0; i < 2000; i++) {
        weather.tick();
    }
    EXPECT_EQ(weather.getCurrentWeather(), 0); // soleil
    ASSERT_EQ(received.size(), 3u);
    EXPECT_EQ(received.back().weatherId, 0);
}

// test 002: vérifie que la météo ne change pas avant l'intervalle
TEST(WeatherTest, NoChangeBeforeInterval) {
    int broadcastCount = 0;
    Weather weather([&](MessageType, const void*, int) {
        broadcastCount++;
    });

    // simule 1999 ticks (pas assez pour changer)
    for (int i = 0; i < 1999; i++) {
        weather.tick();
    }
    EXPECT_EQ(weather.getCurrentWeather(), 0); // toujours soleil
    EXPECT_EQ(broadcastCount, 0); // aucun broadcast envoyé
}

// test 003: vérifie le cycle complet sur plusieurs rotations
TEST(WeatherTest, MultipleCycles) {
    Weather weather([](MessageType, const void*, int) {});

    // 3 cycles complets = 9 changements = 18000 ticks
    for (int cycle = 0; cycle < 3; cycle++) {
        for (int state = 1; state <= 3; state++) {
            for (int i = 0; i < 2000; i++) {
                weather.tick();
            }
        }
        // après chaque cycle complet, on revient à soleil
        EXPECT_EQ(weather.getCurrentWeather(), 0);
    }
}
