#include "net/MessageHandler.hpp"

void MessageDispatcher::registerHandler(MessageType type, MessageHandler handler) {
    // ajoute le handler à la liste pour ce type de message
    handlers[type].push_back(handler);
}

std::vector<MessageHandler>* MessageDispatcher::getHandlers(MessageType type) {
    auto it = handlers.find(type);
    if (it != handlers.end()) {
        // retourne la liste des handlers pour ce type
        return &it->second;
    }
    // aucun handler trouvé pour ce type
    return nullptr;
}
