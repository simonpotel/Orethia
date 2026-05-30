#include <gtest/gtest.h>
#include <memory>
#include <cstring>
#include "../includes/net/Message.hpp"
#include "../includes/net/WebSocket.hpp"
#include "../includes/game/core/Game.hpp"
#include "../includes/multiplayer/LobbyManager.hpp"
#include "TestUtils.hpp"

// test 001: vérifie l'encodage et le décodage d'un frame websocket
TEST(NetworkTest, WebSocketFrameRoundTrip) {
    // données de test
    std::vector<uint8_t> original = {0x01, 0x02, 0x03, 0x04, 0xFF};

    // encode le frame
    std::vector<uint8_t> frame = WebSocket::encodeFrame(original);
    ASSERT_GT(frame.size(), original.size()); // le frame doit être plus grand (header)

    // décode le frame
    std::vector<uint8_t> decoded;
    bool ok = WebSocket::decodeFrame(frame, decoded);
    ASSERT_TRUE(ok);

    // les données décodées doivent correspondre à l'original
    ASSERT_EQ(decoded.size(), original.size());
    for (size_t i = 0; i < original.size(); i++) {
        EXPECT_EQ(decoded[i], original[i]);
    }
}

// test 002: vérifie l'encodage d'un frame vide
TEST(NetworkTest, WebSocketEmptyFrame) {
    std::vector<uint8_t> empty;
    std::vector<uint8_t> frame = WebSocket::encodeFrame(empty);

    std::vector<uint8_t> decoded;
    bool ok = WebSocket::decodeFrame(frame, decoded);
    ASSERT_TRUE(ok);
    EXPECT_EQ(decoded.size(), 0u);
}

// test 003: vérifie l'envoi et la réception d'un paquet via socket (S2C_ENTITY_UPDATE)
TEST(NetworkTest, SendAndReceivePacket) {
    LobbyManager manager(nullptr);
    manager.init();
    auto game = manager.getGame(0);
    ASSERT_NE(game, nullptr);

    TestNetworkClient client;
    client.connectTo(game);

    // crée une entité avec un modèle valide
    auto entity = game->createStaticEntity(
        42.0f, 0.0f, 84.0f, 0, 0, 0, 1.0f, 0, "Characters/Archer.glb");
    client.drain();

    // change l'animation pour déclencher un broadcast S2C_ENTITY_UPDATE
    entity->setAnimId(2);

    std::vector<uint8_t> payload;
    ASSERT_TRUE(client.waitForPacket(MessageType::S2C_ENTITY_UPDATE, payload));

    // vérifie le header
    ASSERT_GE(payload.size(), sizeof(MessageHeader));
    MessageHeader* header = reinterpret_cast<MessageHeader*>(payload.data());
    EXPECT_EQ(header->type, MessageType::S2C_ENTITY_UPDATE);
    EXPECT_EQ(header->size, sizeof(PacketEntityUpdate));

    // vérifie les données
    PacketEntityUpdate* p = reinterpret_cast<PacketEntityUpdate*>(
        payload.data() + sizeof(MessageHeader));
    EXPECT_FLOAT_EQ(p->state.x, 42.0f);
    EXPECT_FLOAT_EQ(p->state.z, 84.0f);
    EXPECT_EQ(p->state.animId, 2);
}

// test 004: vérifie que plusieurs clients reçoivent le même broadcast
TEST(NetworkTest, MultiClientBroadcast) {
    LobbyManager manager(nullptr);
    manager.init();
    auto game = manager.getGame(0);
    ASSERT_NE(game, nullptr);

    // connecte 2 clients (maxPlayers=2 par défaut)
    TestNetworkClient client1;
    TestNetworkClient client2;
    client1.connectTo(game);
    client2.connectTo(game);

    // crée une entité
    auto entity = game->createStaticEntity(
        1.0f, 2.0f, 3.0f, 0, 0, 0, 1.0f, 0, "Characters/Viking.glb");
    client1.drain();
    client2.drain();

    // change l'animation pour déclencher un broadcast S2C_ENTITY_UPDATE à tous
    entity->setAnimId(4);

    // les 2 clients doivent recevoir S2C_ENTITY_UPDATE
    std::vector<uint8_t> p1, p2;
    EXPECT_TRUE(client1.waitForPacket(MessageType::S2C_ENTITY_UPDATE, p1));
    EXPECT_TRUE(client2.waitForPacket(MessageType::S2C_ENTITY_UPDATE, p2));
}

TEST(NetworkTest, LobbyPlayersIncludesAIEntries) {
    LobbyManager manager(nullptr);
    manager.init();

    const int lobbyId = manager.createDynamicGame(1234, 60, 20, 4, true, 2);
    auto game = manager.getGame(lobbyId);
    ASSERT_NE(game, nullptr);

    TestNetworkClient client;
    client.connectTo(game);

    std::vector<uint8_t> payload;
    ASSERT_TRUE(client.waitForPacket(MessageType::S2C_LOBBY_PLAYERS, payload));
    ASSERT_GE(payload.size(), sizeof(MessageHeader) + sizeof(int));

    const MessageHeader* header = reinterpret_cast<const MessageHeader*>(payload.data());
    EXPECT_EQ(header->type, MessageType::S2C_LOBBY_PLAYERS);

    const PacketLobbyPlayers* packet = reinterpret_cast<const PacketLobbyPlayers*>(
        payload.data() + sizeof(MessageHeader));
    EXPECT_EQ(packet->count, 3);

    int humanCount = 0;
    int aiCount = 0;
    for (int i = 0; i < packet->count; ++i) {
        if (packet->players[i].isAI) {
            aiCount++;
        } else {
            humanCount++;
        }
    }

    EXPECT_EQ(humanCount, 1);
    EXPECT_EQ(aiCount, 2);
}

TEST(NetworkTest, DynamicLobbyWithOnlyAIIsDeletedWhenLastHumanLeaves) {
    LobbyManager manager(nullptr);
    manager.init();

    const int lobbyId = manager.createDynamicGame(1234, 60, 20, 4, true, 2);
    auto game = manager.getGame(lobbyId);
    ASSERT_NE(game, nullptr);
    ASSERT_TRUE(game->addPlayer(9001));

    EXPECT_EQ(game->getHumanPlayerCount(), 1);
    EXPECT_EQ(game->getTotalPlayerCount(), 3);

    game->removePlayer(9001);
    manager.deleteDynamicGameIfEmpty(lobbyId);

    EXPECT_EQ(manager.getGame(lobbyId), nullptr);
}

// test 005: vérifie la structure des paquets binaires (taille et alignement)
TEST(NetworkTest, PacketStructSizes) {
    // vérifie que les structs ont les bonnes tailles grâce au #pragma pack(1)
    // le MessageHeader doit contenir un type (int) et une taille (int)
    EXPECT_EQ(sizeof(MessageHeader), sizeof(int) + sizeof(int));

    // vérifie que EntityState contient tous les champs attendus
    EXPECT_GT(sizeof(EntityState), 0u);

    // vérifie la taille du PacketWeatherChange (un seul int)
    EXPECT_EQ(sizeof(PacketWeatherChange), sizeof(int));

    // vérifie que PacketChatSend a bien 256 bytes pour le message
    EXPECT_EQ(sizeof(PacketChatSend), 256u);

    // vérifie que ChatMessageData a bien 64 + 256 bytes
    EXPECT_EQ(sizeof(ChatMessageData), 64u + 256u);
}

// test 006: vérifie l'extraction de la clé websocket depuis une requête http
TEST(NetworkTest, ExtractWebSocketKey) {
    std::string request =
        "GET /ws HTTP/1.1\r\n"
        "Host: localhost:8080\r\n"
        "Upgrade: websocket\r\n"
        "Connection: Upgrade\r\n"
        "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n"
        "Sec-WebSocket-Version: 13\r\n\r\n";

    std::string key = WebSocket::extractWebSocketKey(request);
    EXPECT_EQ(key, "dGhlIHNhbXBsZSBub25jZQ==");
}

// test 007: vérifie la génération de la réponse au handshake websocket
TEST(NetworkTest, ExtractWebSocketKeyCaseInsensitiveAndTrimmed) {
    std::string request =
        "GET /ws HTTP/1.1\r\n"
        "host: localhost:8080\r\n"
        "upgrade: websocket\r\n"
        "sec-websocket-key:dGhlIHNhbXBsZSBub25jZQ==  \r\n"
        "sec-websocket-version: 13\r\n\r\n";

    std::string key = WebSocket::extractWebSocketKey(request);
    EXPECT_EQ(key, "dGhlIHNhbXBsZSBub25jZQ==");
}

TEST(NetworkTest, ExtractWebSocketKeyFromCompletedPartialRequest) {
    std::string request =
        "GET /ws HTTP/1.1\r\n"
        "Host: localhost:8080\r\n"
        "Upgrade: websocket\r\n";

    EXPECT_EQ(WebSocket::extractWebSocketKey(request), "");

    request +=
        "Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n"
        "Sec-WebSocket-Version: 13\r\n\r\n";

    EXPECT_EQ(WebSocket::extractWebSocketKey(request), "dGhlIHNhbXBsZSBub25jZQ==");
}

TEST(NetworkTest, WebSocketHandshakeResponse) {
    // clé de test RFC 6455
    std::string key = "dGhlIHNhbXBsZSBub25jZQ==";
    std::string response = WebSocket::createHandshakeResponse(key);

    // la réponse doit contenir les headers attendus
    EXPECT_NE(response.find("101 Switching Protocols"), std::string::npos);
    EXPECT_NE(response.find("Upgrade: websocket"), std::string::npos);
    EXPECT_NE(response.find("Sec-WebSocket-Accept:"), std::string::npos);
}
