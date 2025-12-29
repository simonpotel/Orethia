#ifndef NET_CONNECTION_HPP
#define NET_CONNECTION_HPP

#include <net/Message.hpp>
#include <net/WebSocket.hpp>
#include <string>
#include <thread>
#include <atomic>
#include <vector>
#include <cstdint>
#include <functional>

namespace net {

// gère la connexion websocket tcp vers le server
// réutilise WebSocket::decodeFrame() du server pour décoder les frames reçues
class Connection {
public:
    // callback appelé quand un payload websocket est décodé (bytes bruts, pas encore parsé)
    using RawPayloadCallback = std::function<void(const std::vector<uint8_t>&)>;

    Connection(const std::string& host, int port);
    ~Connection();

    // ouvre la connexion tcp et effectue le handshake websocket
    bool connect();
    // ferme la connexion et arrête le thread de réception
    void disconnect();
    // retourne l'état de la connexion
    bool isConnected() const;
    
    // envoie un message avec header (type + size + data)
    bool sendMessage(MessageType type, const void* data, int size);
    
    // définit le callback pour les payloads bruts reçus
    void setRawPayloadCallback(RawPayloadCallback callback);

private:
    std::string host;
    int port;
    int socketFd;
    std::atomic<bool> connected;
    std::thread receiveThread;
    RawPayloadCallback rawPayloadCallback;

    // effectue le handshake http upgrade vers websocket
    bool performHandshake();
    // boucle de réception qui tourne dans un thread séparé
    void receiveLoop();
    // encode une frame websocket côté client (avec masquage obligatoire rfc 6455)
    std::vector<uint8_t> encodeClientFrame(const std::vector<uint8_t>& payload);
    // génère une clé websocket aléatoire en base64
    std::string generateWebSocketKey();
};

} // namespace net

#endif
