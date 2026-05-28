#ifndef CHAT_HPP
#define CHAT_HPP

#include <vector>
#include <functional>
#include "net/Message.hpp"

class Chat {
public:
    using BroadcastFunc = std::function<void(MessageType, const void*, int)>;

    Chat(BroadcastFunc broadcast) : broadcast(broadcast) {}

    void onChatReceive(int clientSocket, const char* message);
    void sendSystemMessage(const char* sender, const char* message);
    const std::vector<ChatMessageData>& getChatHistory() const { return chatHistory; }

private:
    std::vector<ChatMessageData> chatHistory;
    BroadcastFunc broadcast;
};

#endif
