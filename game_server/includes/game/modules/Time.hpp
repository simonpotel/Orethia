#ifndef TIME_HPP
#define TIME_HPP

#include <functional>
#include "net/Message.hpp"

// gère le temps qui passe (cycle jour/nuit) et synchronise avec les clients
class Time {
public:
    using BroadcastFunc = std::function<void(MessageType, const void*, int)>;
    
    Time(BroadcastFunc broadcast) : broadcast(broadcast) {}
    
    void tick(float deltaTime, bool gameStarted);
    float getTimeOfDay() const { return timeOfDay; }
    
private:
    float timeOfDay = 0.75f; // démarre à 18h (0.75 * 24)
    float lastBroadcastTime = 0.0f;
    static constexpr float DAY_DURATION_SECONDS = 120.0f;
    static constexpr float NIGHT_DURATION_SECONDS = 30.0f;
    static constexpr float CYCLE_DURATION_SECONDS = DAY_DURATION_SECONDS + NIGHT_DURATION_SECONDS;
    static constexpr float TIME_SPEED = 1.0f / CYCLE_DURATION_SECONDS; // 1 cycle complet = 2 min de jour + 30 s de nuit
    static constexpr float BROADCAST_INTERVAL = 10.0f; // toutes les 10s
    
    BroadcastFunc broadcast;
};

#endif
