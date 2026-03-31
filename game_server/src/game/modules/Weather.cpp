#include "game/modules/Weather.hpp"
#include <cstring>

void Weather::tick() {
    weatherTimer++;
    if (weatherTimer >= WEATHER_CHANGE_INTERVAL) {
        weatherTimer = 0;
        // change la météo et broadcast aux clients
        if (currentWeather == 0) { // Clear -> Rain
            currentWeather = 1;
        } else if (currentWeather == 1) { // Rain -> Snow
            currentWeather = 2;
        } else { // Snow -> Clear (loop)
            currentWeather = 0;
        }

        PacketWeatherChange packet;
        memset(&packet, 0, sizeof(packet));
        packet.weatherId = currentWeather;
        broadcast(MessageType::S2C_WEATHER_CHANGE, &packet, sizeof(packet));
    }
}
