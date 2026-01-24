#include "game/core/Weather.hpp"
#include <cstring>

void Weather::tick() {
    weatherTimer++;
    if (weatherTimer >= WEATHER_CHANGE_INTERVAL) {
        weatherTimer = 0;
        // change la météo et broadcast aux clients
        if (currentWeather == 1) { // Rain -> Thunder
            currentWeather = 3;
        } else if (currentWeather == 3) { // Thunder -> Snow
            currentWeather = 2;
        } else if (currentWeather == 2) { // Snow -> Clear (loop)
            currentWeather = 0;
        } else { // Clear -> Rain
            currentWeather = 1;
        }

        PacketWeatherChange packet;
        memset(&packet, 0, sizeof(packet));
        packet.weatherId = currentWeather;
        broadcast(MessageType::S2C_WEATHER_CHANGE, &packet, sizeof(packet));
    }
}
