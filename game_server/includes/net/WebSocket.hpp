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

    // opcodes websocket standards (RFC 6455 §5.2)
    enum Opcode {
        OPCODE_CONTINUATION = 0x0,
        OPCODE_TEXT         = 0x1,
        OPCODE_BINARY       = 0x2,
        OPCODE_CLOSE        = 0x8,
        OPCODE_PING         = 0x9,
        OPCODE_PONG         = 0xA,
    };

    // décode un frame websocket à partir d'un offset dans le buffer et retourne le nb d'octets consommés
    // (0 si frame incomplète ou invalide). `outOpcode` reçoit l'opcode du frame décodé.
    static size_t decodeFrameAt(const std::vector<uint8_t>& buffer, size_t offset, std::vector<uint8_t>& payload, uint8_t& outOpcode);
    
    // encode un frame websocket
    static std::vector<uint8_t> encodeFrame(const std::vector<uint8_t>& payload);
    
    // effectue le handshake websocket
    static std::string createHandshakeResponse(const std::string& key);
    
    // parse la requête http pour extraire la clé websocket
    static std::string extractWebSocketKey(const std::string& request);
};

#endif
