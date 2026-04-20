#include "game/modules/Time.hpp"
#include <cmath>

void Time::tick(float deltaTime, bool gameStarted) {
    if (!gameStarted) {
        if (timeOfDay != 0.75f) {
            timeOfDay = 0.75f;
            lastBroadcastTime = 0.0f;

            PacketTimeUpdate packet;
            packet.timeOfDay = timeOfDay;
            broadcast(MessageType::S2C_TIME_UPDATE, &packet, sizeof(packet));
        } else {
            lastBroadcastTime = 0.0f;
        }
        return;
    }

    timeOfDay += deltaTime * TIME_SPEED;
    if (timeOfDay >= 1.0f) {
        timeOfDay -= 1.0f;
    }
    
    if (lastBroadcastTime >= BROADCAST_INTERVAL || lastBroadcastTime == 0.0f) {
        lastBroadcastTime = 0.0001f; // évite de re-broadcaster immédiatement au prochain tick
        
        PacketTimeUpdate packet;
        packet.timeOfDay = timeOfDay;
        broadcast(MessageType::S2C_TIME_UPDATE, &packet, sizeof(packet));
    }
    lastBroadcastTime += deltaTime;
}
