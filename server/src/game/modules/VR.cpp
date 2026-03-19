#include "game/modules/VR.hpp"
#include <cstring>

void VR::onVRPositionReceive(int clientSocket, PacketVRPosition* position) {
    int playerId = getPlayerId(clientSocket);
    if (playerId == -1) return;
    
    vrPlayers[playerId] = *position;
    
    PacketVRPlayerUpdate update;
    update.playerId = playerId;
    update.x = position->x;
    update.y = position->y;
    update.z = position->z;
    update.rotX = position->rotX;
    update.rotY = position->rotY;
    update.rotZ = position->rotZ;
    update.isActive = position->isActive;
    
    broadcast(MessageType::S2C_VR_PLAYER_UPDATE, &update, sizeof(update));
}

void VR::removeVRPlayer(int playerId) {
    if (vrPlayers.find(playerId) != vrPlayers.end()) {
        vrPlayers.erase(playerId);
        PacketVRPlayerUpdate update;
        memset(&update, 0, sizeof(update));
        update.playerId = playerId;
        update.isActive = false;
        broadcast(MessageType::S2C_VR_PLAYER_UPDATE, &update, sizeof(update));
    }
}
