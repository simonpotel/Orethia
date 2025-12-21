#ifndef PACKET_CALLBACK_H
#define PACKET_CALLBACK_H

#include "Packets.h"
#include <functional>
#include <unordered_map>
#include <vector>

// signature d'une fonction callback pour traiter un packet
using PacketCallback = std::function<void(int clientSocket, void* data, int size)>;

// gestionnaire de callbacks pour les différents types de packets
class CallbackManager {
private:
    // map qui associe un type de packet à une liste de callbacks
    std::unordered_map<PacketType, std::vector<PacketCallback>> callbacks;

public:
    // enregistre un nouveau callback pour un type de packet
    void registerCallback(PacketType type, PacketCallback callback);
    // récupère tous les callbacks associés à un type de packet
    std::vector<PacketCallback>* getCallbacks(PacketType type);
};

#endif
