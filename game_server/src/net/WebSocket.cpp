#include "net/WebSocket.hpp"
#include "utils/CryptoUtils.hpp"
#include "utils/StringUtils.hpp"
#include <sstream>
#include <cstring>

// guid magique défini par la RFC 6455
// utilisé pour valider le handshake websocket
static const std::string WEBSOCKET_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";

// crée la réponse http pour le handshake websocket
// le client envoie une clé, on doit répondre avec sha1(clé + guid) encodé en base64
std::string WebSocket::createHandshakeResponse(const std::string& key) {
    // concatène la clé du client avec le guid magique
    std::string acceptKey = key + WEBSOCKET_GUID;
    
    // calcule sha1 et encode en base64
    std::string accept = CryptoUtils::sha1(acceptKey);
    
    // crée la réponse http 101 switching protocols
    std::ostringstream response;
    response << "HTTP/1.1 101 Switching Protocols\r\n";
    response << "Upgrade: websocket\r\n";
    response << "Connection: Upgrade\r\n";
    response << "Sec-WebSocket-Accept: " << accept << "\r\n";
    response << "\r\n";
    
    return response.str();
}

// extrait la clé websocket de la requête http du client
std::string WebSocket::extractWebSocketKey(const std::string& request) {
    return StringUtils::extractValue(request, "Sec-WebSocket-Key: ");
}

// décode une frame websocket pour extraire le payload
// les frames du client sont masquées (xor avec une clé de 4 bytes)
bool WebSocket::decodeFrame(const std::vector<uint8_t>& frame, std::vector<uint8_t>& payload) {
    if (frame.size() < 2) return false;
    
    // byte 0: FIN (1 bit) + opcode (4 bits)
    bool fin = (frame[0] & 0x80) != 0;
    uint8_t opcode = frame[0] & 0x0F;
    
    // byte 1: MASK (1 bit) + payload length (7 bits)
    bool masked = (frame[1] & 0x80) != 0;
    uint64_t payloadLen = frame[1] & 0x7F;
    
    size_t pos = 2;
    
    // si payload length == 126, les 2 bytes suivants contiennent la vraie longueur
    if (payloadLen == 126) {
        if (frame.size() < 4) return false;
        payloadLen = (frame[2] << 8) | frame[3];
        pos = 4;
    } 
    // si payload length == 127, les 8 bytes suivants contiennent la vraie longueur
    else if (payloadLen == 127) {
        if (frame.size() < 10) return false;
        payloadLen = 0;
        for (int i = 0; i < 8; i++) {
            payloadLen = (payloadLen << 8) | frame[2 + i];
        }
        pos = 10;
    }
    
    // si masqué, les 4 bytes suivants sont la clé de masquage
    uint8_t mask[4] = {0};
    if (masked) {
        if (frame.size() < pos + 4) return false;
        memcpy(mask, &frame[pos], 4);
        pos += 4;
    }
    
    // vérifie qu'on a assez de données
    if (frame.size() < pos + payloadLen) return false;
    
    // décode le payload en appliquant le masque (xor)
    payload.resize(payloadLen);
    for (size_t i = 0; i < payloadLen; i++) {
        payload[i] = frame[pos + i] ^ (masked ? mask[i % 4] : 0);
    }
    
    return true;
}

// décode un frame websocket à partir d'un offset dans le buffer
// retourne le nombre d'octets consommés, ou 0 si le frame est incomplet/invalide
// outOpcode reçoit l'opcode (data: 0x1/0x2, contrôle: 0x8 close, 0x9 ping, 0xA pong)
size_t WebSocket::decodeFrameAt(const std::vector<uint8_t>& buffer, size_t offset, std::vector<uint8_t>& payload, uint8_t& outOpcode) {
    if (buffer.size() < offset + 2) return 0;

    outOpcode = buffer[offset] & 0x0F;
    bool masked = (buffer[offset + 1] & 0x80) != 0;
    uint64_t payloadLen = buffer[offset + 1] & 0x7F;

    size_t pos = offset + 2;

    if (payloadLen == 126) {
        if (buffer.size() < pos + 2) return 0;
        payloadLen = ((uint64_t)buffer[pos] << 8) | buffer[pos + 1];
        pos += 2;
    } else if (payloadLen == 127) {
        if (buffer.size() < pos + 8) return 0;
        payloadLen = 0;
        for (int i = 0; i < 8; i++) payloadLen = (payloadLen << 8) | buffer[pos + i];
        pos += 8;
    }

    uint8_t mask[4] = {0};
    if (masked) {
        if (buffer.size() < pos + 4) return 0;
        memcpy(mask, &buffer[pos], 4);
        pos += 4;
    }

    if (buffer.size() < pos + payloadLen) return 0;

    payload.resize(payloadLen);
    for (size_t i = 0; i < payloadLen; i++) {
        payload[i] = buffer[pos + i] ^ (masked ? mask[i % 4] : 0);
    }

    return pos + payloadLen - offset; // octets consommés depuis l'offset
}


// encode un payload en frame websocket
// les frames du serveur ne sont jamais masquées
std::vector<uint8_t> WebSocket::encodeFrame(const std::vector<uint8_t>& payload) {
    std::vector<uint8_t> frame;
    
    // byte 0: FIN=1 (message complet), opcode=2 (binaire)
    frame.push_back(0x82);
    
    // byte 1: MASK=0 (pas de masque), + payload length
    if (payload.size() < 126) {
        // longueur sur 7 bits
        frame.push_back(payload.size());
    } else if (payload.size() < 65536) {
        // longueur sur 16 bits
        frame.push_back(126);
        frame.push_back((payload.size() >> 8) & 0xFF);
        frame.push_back(payload.size() & 0xFF);
    } else {
        // longueur sur 64 bits
        frame.push_back(127);
        for (int i = 7; i >= 0; i--) {
            frame.push_back((payload.size() >> (i * 8)) & 0xFF);
        }
    }
    
    // ajoute le payload (pas de masquage côté serveur)
    frame.insert(frame.end(), payload.begin(), payload.end());
    
    return frame;
}
