#ifndef MESSAGE_HANDLER_H
#define MESSAGE_HANDLER_H

#include "net/Message.hpp"
#include <functional>
#include <unordered_map>
#include <vector>

// signature d'une fonction handler pour traiter un message
using MessageHandler = std::function<void(int clientSocket, void* data, int size)>;

// gestionnaire de handlers pour les différents types de messages
class MessageDispatcher {
private:
    // map qui associe un type de message à une liste de handlers
    std::unordered_map<MessageType, std::vector<MessageHandler>> handlers;

public:
    // enregistre un nouveau handler pour un type de message
    void registerHandler(MessageType type, MessageHandler handler);
    // récupère tous les handlers associés à un type de message
    std::vector<MessageHandler>* getHandlers(MessageType type);
};

#endif
