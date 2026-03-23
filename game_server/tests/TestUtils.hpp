#ifndef TEST_UTILS_HPP
#define TEST_UTILS_HPP

#include <sys/socket.h>
#include <unistd.h>
#include <vector>
#include <gtest/gtest.h>
#include "../includes/net/Message.hpp"
#include "../includes/net/WebSocket.hpp"
#include "../includes/game/core/Game.hpp"

// classe utilitaire pour simuler un client réseau dans les tests
class TestNetworkClient {
public:
    TestNetworkClient() {
        if (socketpair(AF_UNIX, SOCK_STREAM, 0, sv) != 0) {
            throw std::runtime_error("failed to create socketpair");
        }
        
        // configuration des buffers et timeout
        int bufSize = 1024 * 1024;
        setsockopt(sv[0], SOL_SOCKET, SO_SNDBUF, &bufSize, sizeof(bufSize));
        setsockopt(sv[1], SOL_SOCKET, SO_RCVBUF, &bufSize, sizeof(bufSize));

        struct timeval tv;
        tv.tv_sec = 2;
        tv.tv_usec = 0;
        setsockopt(sv[1], SOL_SOCKET, SO_RCVTIMEO, (const char*)&tv, sizeof tv);
    }

    ~TestNetworkClient() {
        close(sv[0]);
        close(sv[1]);
    }

    // rejoint une partie
    void connectTo(std::shared_ptr<Game> game) {
        if (game) {
            game->addPlayer(sv[0]);
        }
    }

    // vide le buffer de réception des messages en attente
    void drain() {
        char buf[8192];
        while (recv(sv[1], buf, sizeof(buf), MSG_DONTWAIT) > 0);
    }

    // attend et décode le prochain message d'un certain type
    bool waitForPacket(MessageType type, std::vector<uint8_t>& outPayload) {
        uint8_t buffer[8192];
        while (true) {
            ssize_t n = recv(sv[1], buffer, sizeof(buffer), 0);
            if (n <= 0) return false;

            std::vector<uint8_t> frame(buffer, buffer + n);
            std::vector<uint8_t> payload;
            if (!WebSocket::decodeFrame(frame, payload)) continue;

            if (payload.size() < sizeof(MessageHeader)) continue;
            MessageHeader* header = reinterpret_cast<MessageHeader*>(payload.data());
            
            if (header->type == type) {
                outPayload = std::move(payload);
                return true;
            }
            // si c'est pas le bon type on continue de lire (ou on s'arrête si besoin)
        }
    }

    int getServerSocket() const { return sv[0]; }
    int getClientSocket() const { return sv[1]; }

private:
    int sv[2];
};

#endif
