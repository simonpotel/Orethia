#include <gtest/gtest.h>
#include <memory>
#include <cstring>
#include <vector>
#include "../includes/game/modules/Chat.hpp"
#include "../includes/net/Message.hpp"
#include "../includes/game/core/Game.hpp"
#include "../includes/multiplayer/LobbyManager.hpp"
#include "TestUtils.hpp"

// test 001: vérifie l'envoi et le stockage d'un message dans l'historique
TEST(ChatTest, StoreInHistory) {
    std::vector<PacketChatNew> received;

    Chat chat([&](MessageType type, const void* data, int size) {
        if (type == MessageType::S2C_CHAT_NEW) {
            received.push_back(*reinterpret_cast<const PacketChatNew*>(data));
        }
    });

    chat.onChatReceive(1001, "salut tout le monde");

    // vérifie l'historique
    const auto& history = chat.getChatHistory();
    ASSERT_EQ(history.size(), 1u);
    EXPECT_STREQ(history[0].message, "salut tout le monde");

    // vérifie le broadcast
    ASSERT_EQ(received.size(), 1u);
    EXPECT_STREQ(received[0].message.message, "salut tout le monde");
}

// test 002: vérifie l'envoi réseau du chat via TestNetworkClient
TEST(ChatTest, BroadcastToClients) {
    LobbyManager manager(nullptr);
    manager.init();
    auto game = manager.getGame(0);
    ASSERT_NE(game, nullptr);

    // connecte deux clients
    TestNetworkClient client1;
    TestNetworkClient client2;
    client1.connectTo(game);
    client2.connectTo(game);
    client1.drain();
    client2.drain();

    // le client 1 envoie un message via la game
    game->onChatReceive(client1.getServerSocket(), "hello");

    // les deux clients doivent recevoir S2C_CHAT_NEW
    std::vector<uint8_t> payload1, payload2;
    ASSERT_TRUE(client1.waitForPacket(MessageType::S2C_CHAT_NEW, payload1));
    ASSERT_TRUE(client2.waitForPacket(MessageType::S2C_CHAT_NEW, payload2));

    // vérifie le contenu du paquet
    PacketChatNew* p = reinterpret_cast<PacketChatNew*>(
        payload2.data() + sizeof(MessageHeader));
    EXPECT_STREQ(p->message.message, "hello");
}

// test 003: vérifie que l'historique accumule tous les messages
TEST(ChatTest, HistoryAccumulation) {
    Chat chat([](MessageType, const void*, int) {});

    // envoie 25 messages
    for (int i = 0; i < 25; i++) {
        std::string msg = "message_" + std::to_string(i);
        chat.onChatReceive(1001, msg.c_str());
    }

    const auto& history = chat.getChatHistory();
    // vérifie que tous les messages sont bien stockés
    EXPECT_EQ(history.size(), 25u);
    EXPECT_STREQ(history.front().message, "message_0");
    EXPECT_STREQ(history.back().message, "message_24");
}

// test 004: vérifie que plusieurs messages s'accumulent correctement
TEST(ChatTest, MultipleMessages) {
    Chat chat([](MessageType, const void*, int) {});

    chat.onChatReceive(1001, "premier");
    chat.onChatReceive(1002, "deuxieme");
    chat.onChatReceive(1003, "troisieme");

    const auto& history = chat.getChatHistory();
    ASSERT_EQ(history.size(), 3u);
    EXPECT_STREQ(history[0].message, "premier");
    EXPECT_STREQ(history[1].message, "deuxieme");
    EXPECT_STREQ(history[2].message, "troisieme");
}
