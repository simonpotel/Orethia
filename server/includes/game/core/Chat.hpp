#ifndef CHAT_HPP
#define CHAT_HPP

#include <vector>
#include <functional>
#include "net/Message.hpp"

// gère les messages de chat (historique + broadcast)
class Chat {
public:
    using BroadcastFunc = std::function<void(MessageType, const void*, int)>;
    
    Chat(BroadcastFunc broadcast) : broadcast(broadcast) {}
    
    void onChatReceive(int clientSocket, const char* message); // reçoit un message de chat du client
    const std::vector<ChatMessageData>& getChatHistory() const { return chatHistory; } // retourne l'historique des messages de chat
    
private:
    std::vector<ChatMessageData> chatHistory; // historique des messages de chat
    BroadcastFunc broadcast; // fonction de broadcast du Network qui va broadcast les messages de chat à tous les clients de la game
};

#endif
