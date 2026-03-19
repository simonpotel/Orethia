#include "game/modules/Time.hpp"
#include <cmath>

void Time::tick(float deltaTime) {
    timeOfDay += deltaTime * TIME_SPEED;
    if (timeOfDay >= 1.0f) {
        timeOfDay -= 1.0f;
    }
    
    lastBroadcastTime += deltaTime;
    if (lastBroadcastTime >= BROADCAST_INTERVAL) {
        lastBroadcastTime = 0.0f;
        
        PacketTimeUpdate packet;
        packet.timeOfDay = timeOfDay;
        broadcast(MessageType::S2C_TIME_UPDATE, &packet, sizeof(packet));
    }
}
