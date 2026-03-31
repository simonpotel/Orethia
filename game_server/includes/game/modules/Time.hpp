#ifndef TIME_HPP
#define TIME_HPP

#include <functional>
#include "net/Message.hpp"

// gère le temps qui passe (cycle jour/nuit) et synchronise avec les clients
class Time {
public:
    using BroadcastFunc = std::function<void(MessageType, const void*, int)>;
    
    Time(BroadcastFunc broadcast) : broadcast(broadcast) {}
    
    void tick(float deltaTime);
    float getTimeOfDay() const { return timeOfDay; }
    
private:
    float timeOfDay = 0.75f; // démarre à 18h (0.75 * 24)
    float lastBroadcastTime = 0.0f;
    static constexpr float TIME_SPEED = 0.008f; // vitesse du temps
    static constexpr float BROADCAST_INTERVAL = 1.0f; // toutes les 1s
    
    BroadcastFunc broadcast;
};

#endif
