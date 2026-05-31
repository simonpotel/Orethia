#include "game/modules/Chat.hpp"
#include <cstring>
#include <cstdio>

void Chat::onChatReceive(int clientSocket, const char* message) {
    ChatMessageData chatMsg;
    memset(&chatMsg, 0, sizeof(chatMsg));

    std::string sender;
    if (senderResolver) {
        sender = senderResolver(clientSocket);
    }
    if (sender.empty()) {
        sender = "Client " + std::to_string(clientSocket);
    }
    snprintf(chatMsg.sender, sizeof(chatMsg.sender), "%s", sender.c_str());

    strncpy(chatMsg.message, message, 256);
    chatMsg.message[255] = '\0';
    
    chatHistory.push_back(chatMsg);
    
    PacketChatNew packet;
    packet.message = chatMsg;
    
    broadcast(MessageType::S2C_CHAT_NEW, &packet, sizeof(packet));
}

void Chat::sendSystemMessage(const char* sender, const char* message) {
    ChatMessageData chatMsg;
    memset(&chatMsg, 0, sizeof(chatMsg));
    snprintf(chatMsg.sender, sizeof(chatMsg.sender), "%s", sender ? sender : "System");
    strncpy(chatMsg.message, message ? message : "", sizeof(chatMsg.message));
    chatMsg.message[sizeof(chatMsg.message) - 1] = '\0';

    chatHistory.push_back(chatMsg);

    PacketChatNew packet;
    packet.message = chatMsg;

    broadcast(MessageType::S2C_CHAT_NEW, &packet, sizeof(packet));
}
