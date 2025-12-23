#include "net/Message.hpp"
#include "net/WebSocket.hpp"
#include <iostream>
#include <vector>

#ifdef _WIN32
    #include <winsock2.h>
    #define close(s) closesocket(s)
#else
    #include <sys/socket.h>
    #include <unistd.h>
#endif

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
    
    // send raw bytes of the frame
    if (::send(socket, (const char*)frame.data(), frame.size(), 0) != (ssize_t)frame.size()) {
        return false;
    }
    
    return true;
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
