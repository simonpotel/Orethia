#include "net/Message.hpp"
#include "net/WebSocket.hpp"
#include <cerrno>
#include <chrono>
#include <cstring>
#include <iostream>
#include <memory>
#include <mutex>
#include <unordered_map>
#include <vector>

#ifdef _WIN32
    #include <winsock2.h>
    #define close(s) closesocket(s)
#else
    #include <sys/socket.h>
    #include <unistd.h>
#endif

namespace {
std::mutex gSocketMutexesMutex;
std::unordered_map<int, std::shared_ptr<std::mutex>> gSocketMutexes;

std::shared_ptr<std::mutex> getSocketMutex(int socket) {
    std::lock_guard<std::mutex> lock(gSocketMutexesMutex);
    auto& mutex = gSocketMutexes[socket];
    if (!mutex) mutex = std::make_shared<std::mutex>();
    return mutex;
}

bool sendAllFrame(int socket, const std::vector<uint8_t>& frame, MessageType type, MessageType batchType, int packetCount) {
    auto socketMutex = getSocketMutex(socket);
    std::lock_guard<std::mutex> socketLock(*socketMutex);

    const auto start = std::chrono::steady_clock::now();
    size_t sentTotal = 0;
    int sendCalls = 0;

    while (sentTotal < frame.size()) {
#ifdef MSG_NOSIGNAL
        const int flags = MSG_NOSIGNAL;
#else
        const int flags = 0;
#endif
        ssize_t sent = ::send(
            socket,
            reinterpret_cast<const char*>(frame.data() + sentTotal),
            frame.size() - sentTotal,
            flags
        );
        sendCalls++;

        if (sent <= 0) {
            const int err = errno;
            std::cerr << "[NET_SEND] ERROR socket=" << socket
                      << " type=" << static_cast<int>(type)
                      << " batchType=" << static_cast<int>(batchType)
                      << " packets=" << packetCount
                      << " sent=" << sentTotal << "/" << frame.size()
                      << " calls=" << sendCalls
                      << " errno=" << err << " (" << std::strerror(err) << ")"
                      << std::endl;
            return false;
        }

        sentTotal += static_cast<size_t>(sent);
    }

    const auto elapsed = std::chrono::duration_cast<std::chrono::milliseconds>(
        std::chrono::steady_clock::now() - start
    ).count();

    if (elapsed >= 25 || sendCalls > 1 || frame.size() >= 64 * 1024) {
        std::cout << "[NET_SEND] socket=" << socket
                  << " type=" << static_cast<int>(type)
                  << " batchType=" << static_cast<int>(batchType)
                  << " packets=" << packetCount
                  << " bytes=" << frame.size()
                  << " calls=" << sendCalls
                  << " ms=" << elapsed
                  << std::endl;
    }

    return true;
}
}

bool Message::send(int socket, MessageType type, const void* data, int size) {
    // prepare buffer with [header] + [data]
    std::vector<uint8_t> buffer(sizeof(MessageHeader) + size);
    
    MessageHeader header;
    header.type = type;
    header.size = size;
    
    // copy header
    std::memcpy(buffer.data(), &header, sizeof(MessageHeader));
    
    // copy data
    if (size > 0 && data) {
        std::memcpy(buffer.data() + sizeof(MessageHeader), data, size);
    }
    
    // encode as WebSocket frame
    std::vector<uint8_t> frame = WebSocket::encodeFrame(buffer);
    
    return sendAllFrame(socket, frame, type, static_cast<MessageType>(0), 1);
}

bool Message::receive(int socket, MessageHeader& header, void*& data) {
    // reçoit le header du message
    int received = recv(socket, (char*)&header, sizeof(MessageHeader), 0);
    
    if (received != sizeof(MessageHeader)) {
        return false;
    }
    
    // reçoit les données si le message en contient
    if (header.size > 0) {
        data = new char[header.size];
        received = recv(socket, (char*)data, header.size, 0);
        
        if (received != header.size) {
            delete[] (char*)data;
            data = nullptr;
            return false;
        }
    } else {
        data = nullptr;
    }
    
    return true;
}

bool Message::sendBatches(int socket, MessageType packetType, const std::vector<const void*>& packets, int packetSize) {
    if (packets.empty()) return true;

    // calcule combien de packets peuvent tenir dans un batch
    // MAX_BATCH_SIZE - (MessageHeader + BatchHeader)
    size_t headersSize = sizeof(MessageHeader) + sizeof(BatchHeader);
    size_t availableSize = MAX_BATCH_SIZE > headersSize ? MAX_BATCH_SIZE - headersSize : 0;
    
    // au moins 1 packet par batch si possible, sinon 0
    size_t maxPacketsPerBatch = packetSize > 0 ? availableSize / packetSize : 0;
    
    if (maxPacketsPerBatch == 0) {
        std::cerr << "Packet size too large for batching: " << packetSize << std::endl;
        return false;
    }

    size_t totalPackets = packets.size();
    size_t processed = 0;

    while (processed < totalPackets) {
        size_t remaining = totalPackets - processed;
        size_t count = remaining > maxPacketsPerBatch ? maxPacketsPerBatch : remaining;

        if (!sendRawBatch(socket, packetType, packets, processed, count, packetSize)) {
            return false;
        }

        processed += count;
    }

    return true;
}

bool Message::sendRawBatch(int socket, MessageType packetType, const std::vector<const void*>& packets, int startIdx, int count, int packetSize) {
    // calcule la taille de ce batch spécifique
    int batchDataSize = sizeof(BatchHeader) + (count * packetSize);
    
    // crée le buffer complet: [MessageHeader] + [BatchHeader] + [packets...]
    std::vector<uint8_t> buffer(sizeof(MessageHeader) + batchDataSize);
    
    // écrit le message header (type = S2C_BATCH)
    MessageHeader msgHeader;
    msgHeader.type = MessageType::S2C_BATCH;
    msgHeader.size = batchDataSize;
    std::memcpy(buffer.data(), &msgHeader, sizeof(MessageHeader));
    
    // écrit le batch header
    BatchHeader batchHeader;
    batchHeader.packetType = packetType;
    batchHeader.count = count;
    batchHeader.packetSize = packetSize;
    std::memcpy(buffer.data() + sizeof(MessageHeader), &batchHeader, sizeof(BatchHeader));
    
    // copie les packets du segment concerné
    size_t offset = sizeof(MessageHeader) + sizeof(BatchHeader);
    for (int i = 0; i < count; i++) {
        std::memcpy(buffer.data() + offset, packets[startIdx + i], packetSize);
        offset += packetSize;
    }
    
    // encode en frame websocket et envoie
    std::vector<uint8_t> frame = WebSocket::encodeFrame(buffer);
    
    return sendAllFrame(socket, frame, MessageType::S2C_BATCH, packetType, count);
}
