#include "net/Client.hpp"
#include <cstring>

namespace net {

Client::Client(const std::string& host, int port)
    : connection(std::make_unique<Connection>(host, port)), globalHandler(nullptr), running(false) {
    
    // configure le callback pour traiter les messages reçus
    connection->setRawPayloadCallback([this](const std::vector<uint8_t>& data) {
        processMessage(data);
    });
}

Client::~Client() {
    stop();
}

bool Client::start() {
    if (running) return true;
    
    if (!connection->connect()) {
        return false;
    }
    
    running = true;
    return true;
}

void Client::stop() {
    if (!running) return;
    running = false;
    connection->disconnect();
}

bool Client::isRunning() const {
    return running && connection->isConnected();
}

bool Client::send(MessageType type, const void* data, int size) {
    if (!running) return false;
    return connection->sendMessage(type, data, size);
}

void Client::on(MessageType type, PacketHandler handler) {
    handlers[type] = handler;
}

void Client::onAny(GlobalHandler handler) {
    globalHandler = handler;
}

void Client::processMessage(const std::vector<uint8_t>& data) {
    // vérifie qu'on a au moins le header
    if (data.size() < sizeof(MessageHeader)) return;
    
    // lit le header (même format que le server)
    MessageHeader header;
    std::memcpy(&header, data.data(), sizeof(MessageHeader));
    
    // vérifie qu'on a toutes les données
    if (data.size() < sizeof(MessageHeader) + header.size) return;
    
    const void* payload = data.data() + sizeof(MessageHeader);
    
    // les batchs sont traités différemment
    if (header.type == MessageType::S2C_BATCH) {
        processBatch(payload, header.size);
        return;
    }
    
    // appelle le handler global si défini
    if (globalHandler) {
        globalHandler(header.type, payload, header.size);
    }
    
    // appelle le handler spécifique si défini
    auto it = handlers.find(header.type);
    if (it != handlers.end()) {
        it->second(payload, header.size);
    }
}

void Client::processBatch(const void* data, int size) {
    // vérifie qu'on a au moins le batch header
    if (size < (int)sizeof(BatchHeader)) return;
    
    // lit le batch header
    BatchHeader batchHeader;
    std::memcpy(&batchHeader, data, sizeof(BatchHeader));
    
    // vérifie qu'on a tous les packets
    int expectedSize = sizeof(BatchHeader) + (batchHeader.count * batchHeader.packetSize);
    if (size < expectedSize) return;
    
    const uint8_t* packetData = static_cast<const uint8_t*>(data) + sizeof(BatchHeader);
    
    // traite chaque packet du batch
    for (int i = 0; i < batchHeader.count; i++) {
        const void* packet = packetData + (i * batchHeader.packetSize);
        
        // handler global
        if (globalHandler) {
            globalHandler(batchHeader.packetType, packet, batchHeader.packetSize);
        }
        
        // handler spécifique
        auto it = handlers.find(batchHeader.packetType);
        if (it != handlers.end()) {
            it->second(packet, batchHeader.packetSize);
        }
    }
}

} // namespace net
