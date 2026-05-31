#ifndef CHAT_HPP
#define CHAT_HPP

#include <vector>
#include <functional>
#include <string>
#include "net/Message.hpp"

class Chat {
public:
    using BroadcastFunc = std::function<void(MessageType, const void*, int)>;
    using SenderResolver = std::function<std::string(int)>;

    Chat(BroadcastFunc broadcast, SenderResolver senderResolver = nullptr)
        : broadcast(broadcast), senderResolver(senderResolver) {}

    void onChatReceive(int clientSocket, const char* message);
    void sendSystemMessage(const char* sender, const char* message);
    const std::vector<ChatMessageData>& getChatHistory() const { return chatHistory; }

private:
    std::vector<ChatMessageData> chatHistory;
    BroadcastFunc broadcast;
    SenderResolver senderResolver;
};

#endif
