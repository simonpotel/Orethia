#ifndef WEATHER_HPP
#define WEATHER_HPP

#include <functional>
#include "net/Message.hpp"

// gère les changements de météo (soleil, pluie, neige, etc.)
class Weather {
public:
    using BroadcastFunc = std::function<void(MessageType, const void*, int)>;
    
    Weather(BroadcastFunc broadcast) : broadcast(broadcast) {}
    
    void tick(bool gameStarted, float timeOfDay);
    int getCurrentWeather() const { return currentWeather; }
    static bool isNightTime(float timeOfDay);
    
private:
    int currentWeather = 0;
    int currentStep = 0;    // index dans la séquence de météo
    int weatherTimer = 0;
    static constexpr int WEATHER_CHANGE_INTERVAL = 2000;
    
    BroadcastFunc broadcast;
};

#endif
