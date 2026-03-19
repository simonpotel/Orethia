#ifndef VR_HPP
#define VR_HPP

#include <map>
#include <functional>
#include "net/Message.hpp"

// gère les positions VR des joueurs (casque, manettes)
class VR {
public:
    using BroadcastFunc = std::function<void(MessageType, const void*, int)>;
    using GetPlayerIdFunc = std::function<int(int)>;
    
    VR(BroadcastFunc broadcast, GetPlayerIdFunc getPlayerId) 
        : broadcast(broadcast), getPlayerId(getPlayerId) {}
    
    void onVRPositionReceive(int clientSocket, PacketVRPosition* position);
    void removeVRPlayer(int playerId);
    const std::map<int, PacketVRPosition>& getVRPlayers() const { return vrPlayers; }
    
private:
    std::map<int, PacketVRPosition> vrPlayers;
    BroadcastFunc broadcast;
    GetPlayerIdFunc getPlayerId;
};

#endif
