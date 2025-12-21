#include "PacketCallback.h"

void CallbackManager::registerCallback(PacketType type, PacketCallback callback) {
    // ajoute le callback à la liste pour ce type de packet
    callbacks[type].push_back(callback);
}

std::vector<PacketCallback>* CallbackManager::getCallbacks(PacketType type) {
    auto it = callbacks.find(type);
    if (it != callbacks.end()) {
        // retourne la liste des callbacks pour ce type
        return &it->second;
    }
    // aucun callback trouvé pour ce type
    return nullptr;
}
