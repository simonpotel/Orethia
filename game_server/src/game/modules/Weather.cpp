#include "game/modules/Weather.hpp"
#include <cstring>

static constexpr int WEATHER_SEQUENCE[] = { 0, 1, 0, 2, 3 };
static constexpr int WEATHER_SEQUENCE_LEN = 5;
static constexpr float NIGHT_EDGE = 0.1f;
static constexpr float NIGHT_START = 0.9f;

bool Weather::isNightTime(float timeOfDay) {
    return timeOfDay < NIGHT_EDGE || timeOfDay >= NIGHT_START;
}

void Weather::tick(bool gameStarted, float timeOfDay) {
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

    if (currentWeather == 1 && !isNightTime(timeOfDay)) {
        currentWeather = 0;

        PacketWeatherChange packet;
        memset(&packet, 0, sizeof(packet));
        packet.weatherId = currentWeather;
        broadcast(MessageType::S2C_WEATHER_CHANGE, &packet, sizeof(packet));
    }

    weatherTimer++;
    if (weatherTimer >= WEATHER_CHANGE_INTERVAL) {
        weatherTimer = 0;
        currentStep = (currentStep + 1) % WEATHER_SEQUENCE_LEN;
        currentWeather = WEATHER_SEQUENCE[currentStep];
        if (currentWeather == 1 && !isNightTime(timeOfDay)) {
            currentWeather = 0;
        }

        PacketWeatherChange packet;
        memset(&packet, 0, sizeof(packet));
        packet.weatherId = currentWeather;
        broadcast(MessageType::S2C_WEATHER_CHANGE, &packet, sizeof(packet));
    }
}
