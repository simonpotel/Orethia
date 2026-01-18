#include "game/core/Weather.hpp"
#include <cstring>

void Weather::tick() {
    weatherTimer++;
    if (weatherTimer >= WEATHER_CHANGE_INTERVAL) {
        weatherTimer = 0;
        // change la météo et broadcast aux clients
        currentWeather = (currentWeather + 1) % 3;
        PacketWeatherChange packet;
        memset(&packet, 0, sizeof(packet));
        packet.weatherId = currentWeather;
        broadcast(MessageType::S2C_WEATHER_CHANGE, &packet, sizeof(packet));
    }
}
