#include <gtest/gtest.h>
#include <memory>
#include <vector>
#include "../includes/game/modules/Weather.hpp"
#include "../includes/net/Message.hpp"
#include "TestUtils.hpp"

// séquence: 0(soleil) -> 1(pluie) -> 0(soleil) -> 2(neige) -> 3(nuit) -> boucle
// nuit = 1 étape sur 5 = 20% du temps

// test 001: vérifie le cycle météo sur la nouvelle séquence à 5 étapes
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

    // étape 1 : soleil -> pluie
    for (int i = 0; i < 2000; i++) { weather.tick(true, 0.95f); }
    EXPECT_EQ(weather.getCurrentWeather(), 1); // pluie
    ASSERT_EQ(received.size(), 1u);
    EXPECT_EQ(received.back().weatherId, 1);

    // étape 2 : pluie -> soleil
    for (int i = 0; i < 2000; i++) { weather.tick(true, 0.5f); }
    EXPECT_EQ(weather.getCurrentWeather(), 0); // retour soleil
    ASSERT_EQ(received.size(), 2u);
    EXPECT_EQ(received.back().weatherId, 0);

    // étape 3 : soleil -> neige
    for (int i = 0; i < 2000; i++) { weather.tick(true, 0.5f); }
    EXPECT_EQ(weather.getCurrentWeather(), 2); // neige
    ASSERT_EQ(received.size(), 3u);
    EXPECT_EQ(received.back().weatherId, 2);

    // étape 4 : neige -> nuit
    for (int i = 0; i < 2000; i++) { weather.tick(true, 0.5f); }
    EXPECT_EQ(weather.getCurrentWeather(), 3); // nuit
    ASSERT_EQ(received.size(), 4u);
    EXPECT_EQ(received.back().weatherId, 3);

    // étape 5 : nuit -> soleil (boucle)
    for (int i = 0; i < 2000; i++) { weather.tick(true, 0.5f); }
    EXPECT_EQ(weather.getCurrentWeather(), 0); // soleil
    ASSERT_EQ(received.size(), 5u);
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
        weather.tick(true, 0.5f);
    }
    EXPECT_EQ(weather.getCurrentWeather(), 0); // toujours soleil
    EXPECT_EQ(broadcastCount, 0); // aucun broadcast envoyé
}

// test 003: vérifie que la nuit représente bien 20% de la séquence (1 étape sur 5)
TEST(WeatherTest, NightRatio) {
    std::vector<int> weatherHistory;

    Weather weather([&](MessageType type, const void* data, int size) {
        if (type == MessageType::S2C_WEATHER_CHANGE) {
            weatherHistory.push_back(reinterpret_cast<const PacketWeatherChange*>(data)->weatherId);
        }
    });

    // simule 2 cycles complets = 10 changements
    for (int i = 0; i < 10 * 2000; i++) {
        weather.tick(true, 0.95f);
    }

    EXPECT_EQ(static_cast<int>(weatherHistory.size()), 10);

    // compte les occurrences de nuit (id=3)
    int nightCount = 0;
    for (int w : weatherHistory) {
        if (w == 3) nightCount++;
    }
    // sur 10 changements, 2 doivent être nuit (20%)
    EXPECT_EQ(nightCount, 2);
}

// test 004: vérifie que la météo ne change pas si la partie n'a pas commencé
TEST(WeatherTest, NoChangeIfGameNotStarted) {
    int broadcastCount = 0;
    Weather weather([&](MessageType, const void*, int) {
        broadcastCount++;
    });

    // simule beaucoup de ticks
    for (int i = 0; i < 10000; i++) {
        weather.tick(false, 0.5f);
    }
    EXPECT_EQ(weather.getCurrentWeather(), 0); // toujours soleil
    EXPECT_EQ(broadcastCount, 0); 
}

TEST(WeatherTest, RainIsSkippedDuringDay) {
    std::vector<PacketWeatherChange> received;

    Weather weather([&](MessageType type, const void* data, int size) {
        if (type == MessageType::S2C_WEATHER_CHANGE) {
            received.push_back(*reinterpret_cast<const PacketWeatherChange*>(data));
        }
    });

    for (int i = 0; i < 2000; i++) {
        weather.tick(true, 0.5f);
    }

    EXPECT_EQ(weather.getCurrentWeather(), 0);
    ASSERT_EQ(received.size(), 1u);
    EXPECT_EQ(received.back().weatherId, 0);
}

TEST(WeatherTest, RainStopsWhenDayStarts) {
    std::vector<PacketWeatherChange> received;

    Weather weather([&](MessageType type, const void* data, int size) {
        if (type == MessageType::S2C_WEATHER_CHANGE) {
            received.push_back(*reinterpret_cast<const PacketWeatherChange*>(data));
        }
    });

    for (int i = 0; i < 2000; i++) {
        weather.tick(true, 0.95f);
    }

    EXPECT_EQ(weather.getCurrentWeather(), 1);

    weather.tick(true, 0.5f);

    EXPECT_EQ(weather.getCurrentWeather(), 0);
    ASSERT_GE(received.size(), 2u);
    EXPECT_EQ(received.back().weatherId, 0);
}

