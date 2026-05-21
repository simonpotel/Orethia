#ifndef WEBSOCKET_H
#define WEBSOCKET_H

#include <string>
#include <vector>
#include <cstdint>

// utilitaires pour le protocole websocket
class WebSocket {
public:
    // décode un frame websocket
    static bool decodeFrame(const std::vector<uint8_t>& frame, std::vector<uint8_t>& payload);

    // décode un frame websocket à partir d'un offset dans le buffer et retourne le nb d'octets consommés
    // (0 si frame incomplète ou invalide)
    static size_t decodeFrameAt(const std::vector<uint8_t>& buffer, size_t offset, std::vector<uint8_t>& payload);
    
    // encode un frame websocket
    static std::vector<uint8_t> encodeFrame(const std::vector<uint8_t>& payload);
    
    // effectue le handshake websocket
    static std::string createHandshakeResponse(const std::string& key);
    
    // parse la requête http pour extraire la clé websocket
    static std::string extractWebSocketKey(const std::string& request);
};

#endif
