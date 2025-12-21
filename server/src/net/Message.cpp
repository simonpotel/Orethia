#include "net/Message.hpp"
#include <iostream>

#ifdef _WIN32
    #include <winsock2.h>
    #define close(s) closesocket(s)
#else
    #include <sys/socket.h>
    #include <unistd.h>
#endif

bool Message::send(int socket, MessageType type, const void* data, int size) {
    MessageHeader header;
    header.type = type;
    header.size = size;
    
    // envoie le header du message
    if (::send(socket, (const char*)&header, sizeof(MessageHeader), 0) != sizeof(MessageHeader)) {
        return false;
    }
    
    // envoie les données si présentes
    if (size > 0 && data) {
        if (::send(socket, (const char*)data, size, 0) != size) {
            return false;
        }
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
