#include "game/modules/Weather.hpp"
#include <cstring>

// séquence de 5 étapes : nuit apparaît 1 fois sur 5 = 20% du temps
// 0=soleil, 1=pluie, 2=neige, 3=nuit
static constexpr int WEATHER_SEQUENCE[] = { 0, 1, 0, 2, 3 };
static constexpr int WEATHER_SEQUENCE_LEN = 5;

void Weather::tick(bool gameStarted) {
    if (!gameStarted) {
        if (currentWeather != 0) {
            currentWeather = 0;
            weatherTimer = 0;
            currentStep = 0;

            PacketWeatherChange packet;
            memset(&packet, 0, sizeof(packet));
            packet.weatherId = currentWeather;
            broadcast(MessageType::S2C_WEATHER_CHANGE, &packet, sizeof(packet));
        } else {
            weatherTimer = 0;
            currentStep = 0;
        }
        return;
    }

    weatherTimer++;
    if (weatherTimer >= WEATHER_CHANGE_INTERVAL) {
        weatherTimer = 0;
        // passe à l'étape suivante dans la séquence
        currentStep = (currentStep + 1) % WEATHER_SEQUENCE_LEN;
        currentWeather = WEATHER_SEQUENCE[currentStep];

        PacketWeatherChange packet;
        memset(&packet, 0, sizeof(packet));
        packet.weatherId = currentWeather;
        broadcast(MessageType::S2C_WEATHER_CHANGE, &packet, sizeof(packet));
    }
}
