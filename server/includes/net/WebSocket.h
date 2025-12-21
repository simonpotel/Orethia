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
    
    // encode un frame websocket
    static std::vector<uint8_t> encodeFrame(const std::vector<uint8_t>& payload);
    
    // effectue le handshake websocket
    static std::string createHandshakeResponse(const std::string& key);
    
    // parse la requête http pour extraire la clé websocket
    static std::string extractWebSocketKey(const std::string& request);
};

#endif
